import {
  callGeminiJson,
  loadEnv,
  logAutomationRun,
  serperSearch,
  supabaseFetch,
} from "./_lib.mjs";

function cleanKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9æøå]/g, "")
    .trim();
}

function enrichPitchSpots(rawSpots, venues) {
  const venueByKey = new Map();
  for (const v of venues || []) {
    venueByKey.set(cleanKey(v.name), v);
  }

  return (Array.isArray(rawSpots) ? rawSpots : []).map((s) => {
    const key = cleanKey(s?.name);
    let matched = venueByKey.get(key) || null;
    if (!matched && key.length >= 4) {
      for (const v of venues || []) {
        const vk = cleanKey(v.name);
        if (vk.includes(key) || key.includes(vk)) {
          matched = v;
          break;
        }
      }
    }
    return {
      name: s?.name || "Oslo Spot",
      neighborhood: s?.neighborhood || matched?.neighborhood || "sentrum",
      in_smakr: Boolean(matched),
      venue_id: matched ? matched.id : null,
      address: s?.address || matched?.address || null,
      google_maps_url: s?.google_maps_url || null,
      source_url: s?.source_url || null,
    };
  });
}

async function main() {
  const startedAt = new Date().toISOString();
  const env = loadEnv();

  try {
    const [venues, posts, queuedSuggestions, recentPitches] = await Promise.all([
      supabaseFetch(env, "venues?select=id,name,address,neighborhood,category"),
      supabaseFetch(
        env,
        "food_posts?select=dish_name,venue_id&order=created_at.desc&limit=30"
      ),
      supabaseFetch(
        env,
        "ad_pitch_suggestions?status=eq.queued&order=created_at.asc&limit=5"
      ),
      supabaseFetch(
        env,
        "ad_pitches?select=title&order=created_at.desc&limit=12"
      ),
    ]);

    const trendSearches = await Promise.all([
      serperSearch(env, "site:meravoslo.no mat OR bakeri OR kafe OR restaurant Oslo", 5),
      serperSearch(env, "site:reddit.com/r/oslo best food OR bakery OR ramen OR cheap eats Oslo", 5),
      serperSearch(env, "site:visitoslo.com street food OR bakery OR cafe OR food hall Oslo", 5),
      serperSearch(env, "Oslo food pop-up OR new bakery OR coffee bar opening 2025 OR 2026", 5),
    ]);

    const suggestionSearches = [];
    for (const sug of queuedSuggestions || []) {
      const q = `${sug.topic} ${sug.neighborhood || ""} Oslo mat cafe restaurant`.trim();
      const results = await serperSearch(env, q, 6);
      suggestionSearches.push({
        suggestion: sug,
        results: results.map((r) => ({ title: r.title, link: r.link, snippet: r.snippet })),
      });
    }

    const liveVenueNames = (venues || []).map((v) => `${v.name} (${v.neighborhood})`);
    const recentTitles = (recentPitches || []).map((p) => p.title);

    const prompt = `You are the creative ad strategist for Smakr, Oslo's dish-level food discovery radar on TikTok & Instagram Reels.

Live venues already in Smakr:
${JSON.stringify(liveVenueNames)}

Recent dish highlights:
${JSON.stringify((posts || []).slice(0, 15).map((p) => p.dish_name))}

Previous pitch titles (DO NOT repeat these topics or formats):
${JSON.stringify(recentTitles)}

Current Oslo trend & food news leads:
${JSON.stringify(
  trendSearches.flat().map((r) => ({ title: r.title, link: r.link, snippet: r.snippet })),
  null,
  2
)}

Queued user topic suggestions to research:
${JSON.stringify(suggestionSearches, null, 2)}

Short-form Oslo ad archetypes to choose from:
1. craving_showdown — head-to-head dish comparison across 2–3 Oslo spots (e.g. best sourdough bun under 60 kr vs viral newcomer)
2. budget_find — concrete NOK price anchor (e.g. full dinner under 180 kr in Oslo, 3 real dishes with exact area)
3. sunday_utility — practical opening-hours solve (e.g. places actually open on Sunday after 16:00 or Monday morning bakeries)
4. local_hot_take — sharp Oslo food debate / unpopular opinion backed by specific dishes
5. neighborhood_pocket — zooming into one specific non-Sentrum pocket (e.g. 3 reasons to get off the tram at Grønland / Torshov)
6. seasonal_drop — limited-time menu drop, winter warmer, or pop-up clock
7. walkable_crawl — A-to-B walking route (USE ONLY IF a queued user suggestion asks for a walk/route)

Instructions:
1) Generate **2 distinct pitches with kind="trend" and suggestion_id=null** picking **2 DIFFERENT archetypes from numbers 1–6** (do NOT propose a walking trail or pastry walk for trend pitches; vary format between "carousel" and "reel" and vary slide_count between 3 and 6).
2) For EACH item in "Queued user topic suggestions" (${(queuedSuggestions || []).length} items), generate 1 pitch with kind="suggestion" and suggestion_id set to that suggestion's exact UUID.

Copy rules:
- Concrete, direct, human copy with specific dishes and Oslo districts. Zero exclamation marks.
- Avoid hype words (elevate, bespoke, seamless, unlock, cutting-edge, hidden gem).
- Each pitch lists 2 to 4 real Oslo spots relevant to the angle (some may already be in Smakr, some missing so we can stage them in Spot Scout).

Return JSON:
{
  "pitches": [
    {
      "suggestion_id": null,
      "kind": "trend",
      "archetype": "budget_find",
      "title": "Short distinct carousel or reel title",
      "hook": "Opening on-screen hook line under 12 words",
      "angle": "1-2 sentences explaining why Oslo viewers save or argue about this right now",
      "format": "carousel",
      "slide_count": 4,
      "slides_outline": [
        "Slide 1: Concrete visual hook + NOK price or dish tension",
        "Slide 2: Spot 1 + exact dish & area",
        "Slide 3: Spot 2 + comparison note or hours check",
        "Slide 4: Where to open the map pins on Smakr"
      ],
      "spots": [
        { "name": "Spot Name", "neighborhood": "gronland", "address": "Street address if known" }
      ],
      "source_links": [
        { "label": "Source", "url": "https://..." }
      ],
      "trend_signal": "What Oslo search signal or food buzz sparked this concept"
    }
  ]
}`;

    const ai = await callGeminiJson(env, prompt, { temperature: 0.7 });
    const rawPitches = Array.isArray(ai?.pitches) ? ai.pitches : [];
    const createdPitches = [];

    for (const p of rawPitches) {
      if (!p?.title || !p?.hook) continue;
      const validSuggestion = (queuedSuggestions || []).find((s) => s.id === p.suggestion_id);
      const kind = validSuggestion ? "suggestion" : "trend";

      const row = {
        suggestion_id: validSuggestion ? validSuggestion.id : null,
        kind,
        title: String(p.title).replace(/!/g, "").trim(),
        hook: String(p.hook).replace(/!/g, "").trim(),
        angle: p.angle ? String(p.angle).replace(/!/g, "").trim() : null,
        format: p.format === "reel" ? "reel" : "carousel",
        slide_count: Number(p.slide_count) || 5,
        slides_outline: Array.isArray(p.slides_outline) ? p.slides_outline : [],
        spots: enrichPitchSpots(p.spots, venues),
        source_links: Array.isArray(p.source_links)
          ? p.source_links.filter((s) => s?.url).slice(0, 4)
          : [],
        trend_signal: p.trend_signal || null,
        status: "new",
      };

      const saved = await supabaseFetch(env, "ad_pitches", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: row,
      });
      createdPitches.push(Array.isArray(saved) ? saved[0] : saved);
    }

    for (const sug of queuedSuggestions || []) {
      await supabaseFetch(env, `ad_pitch_suggestions?id=eq.${sug.id}`, {
        method: "PATCH",
        body: {
          status: "researched",
          updated_at: new Date().toISOString(),
        },
      });
    }

    await logAutomationRun(env, {
      job_name: "ad_radar",
      status: "ok",
      summary: `Generated ${createdPitches.length} ad pitches (${(queuedSuggestions || []).length} from your suggestions).`,
      items_found: (queuedSuggestions || []).length + trendSearches.flat().length,
      items_written: createdPitches.length,
      details: {
        titles: createdPitches.map((p) => p?.title).filter(Boolean),
        researchedSuggestions: (queuedSuggestions || []).map((s) => s.topic),
      },
      started_at: startedAt,
      finished_at: new Date().toISOString(),
    });

    console.log(
      JSON.stringify(
        {
          job: "ad_radar",
          suggestionsProcessed: (queuedSuggestions || []).length,
          pitchesCreated: createdPitches.length,
          titles: createdPitches.map((p) => p?.title).filter(Boolean),
        },
        null,
        2
      )
    );
  } catch (err) {
    try {
      await logAutomationRun(env, {
        job_name: "ad_radar",
        status: "error",
        summary: err instanceof Error ? err.message : "Ad radar failed",
        started_at: startedAt,
        finished_at: new Date().toISOString(),
      });
    } catch {
      // Ignore secondary logging error
    }
    console.error(err);
    process.exit(1);
  }
}

main();

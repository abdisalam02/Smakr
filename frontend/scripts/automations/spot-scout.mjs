import {
  CANONICAL_NEIGHBORHOODS,
  cachePlacePhotoToStorage,
  callGeminiJson,
  googlePlaceSearch,
  inferNeighborhoodFromCoords,
  loadEnv,
  logAutomationRun,
  normalizeNeighborhoodSlug,
  serperSearch,
  slugify,
  supabaseFetch,
} from "./_lib.mjs";

const OSLO_CHAIN_BLOCKLIST =
  /\b(stockfleths|åpent bakeri|aapent bakeri|paradis gelateria|kaffebrenneriet|godt brød|godt brod|w\.?\s?b\.?\s?samson|baker hansen|backstube|espresso house|joe\s*(&|and)\s*the\s*juice|starbucks|mcdonald|burger king|subway|kfc|olivia|egon|peppes|pincho nation|los tacos|deli de luca|7-eleven|narvesen|max burger|wayne'?s coffee|villa paradiso)\b/i;

const REJECTED_PRICE_LEVELS = new Set([
  "PRICE_LEVEL_EXPENSIVE",
  "PRICE_LEVEL_VERY_EXPENSIVE",
]);

const ALLOWED_CATEGORIES = new Set([
  "ramen",
  "pizza",
  "bakery",
  "coffee",
  "cafe",
  "burgers",
  "tacos",
  "sushi",
  "kebabs",
  "thai",
  "indian",
  "korean",
  "vietnamese",
  "mediterranean",
  "dessert",
  "brunch",
  "popup",
  "street_food",
]);

function mapCategory(rawCategory, primaryType) {
  const c = String(rawCategory || "").trim().toLowerCase();
  if (ALLOWED_CATEGORIES.has(c)) return c;
  const p = String(primaryType || "").toLowerCase();
  if (p.includes("bakery")) return "bakery";
  if (p.includes("coffee")) return "coffee";
  if (p.includes("cafe")) return "cafe";
  if (p.includes("pizza")) return "pizza";
  if (p.includes("ramen")) return "ramen";
  if (p.includes("sushi")) return "sushi";
  if (p.includes("hamburger")) return "burgers";
  if (p.includes("mexican")) return "tacos";
  if (p.includes("ice_cream") || p.includes("dessert")) return "dessert";
  return "cafe";
}

function cleanNameKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9æøå]/g, "")
    .trim();
}

async function cachePlacePhotos(env, place, slug, maxCount = 4) {
  const photos = Array.isArray(place?.photos) ? place.photos.slice(0, maxCount) : [];
  const urls = [];
  for (let i = 0; i < photos.length; i++) {
    const photoName = photos[i]?.name;
    if (!photoName) continue;
    const cached = await cachePlacePhotoToStorage(
      env,
      photoName,
      `${slug}-${i}-${Date.now().toString(36)}`
    );
    if (cached) urls.push(cached);
  }
  return urls;
}

async function backfillPendingPhotos(env) {
  const pending = await supabaseFetch(
    env,
    "scout_candidates?status=eq.pending&select=id,name,photo_urls"
  );
  let updated = 0;
  for (const row of pending || []) {
    const current = Array.isArray(row.photo_urls) ? row.photo_urls : [];
    if (current.length >= 2) continue;
    const place = await googlePlaceSearch(env, `${row.name} Oslo Norway`);
    if (!place) continue;
    const photoUrls = await cachePlacePhotos(env, place, slugify(row.name), 4);
    if (photoUrls.length > current.length) {
      await supabaseFetch(env, `scout_candidates?id=eq.${row.id}`, {
        method: "PATCH",
        body: {
          photo_urls: photoUrls,
          updated_at: new Date().toISOString(),
        },
      });
      updated += 1;
    }
  }
  console.log(JSON.stringify({ job: "spot_scout_backfill", updated }, null, 2));
}

async function main() {
  const startedAt = new Date().toISOString();
  const dryRun = process.argv.includes("--dry-run");
  const env = loadEnv();

  if (process.argv.includes("--backfill-photos")) {
    await backfillPendingPhotos(env);
    return;
  }

  try {
    const [venues, existingCandidates] = await Promise.all([
      supabaseFetch(env, "venues?select=id,name,neighborhood,google_place_id"),
      supabaseFetch(env, "scout_candidates?select=id,name,google_place_id,status"),
    ]);

    const counts = new Map(CANONICAL_NEIGHBORHOODS.map((n) => [n.slug, 0]));
    const knownPlaceIds = new Set();
    const knownNames = new Set();

    for (const v of venues || []) {
      const slug = normalizeNeighborhoodSlug(v.neighborhood);
      if (counts.has(slug)) counts.set(slug, (counts.get(slug) || 0) + 1);
      if (v.google_place_id) knownPlaceIds.add(String(v.google_place_id));
      knownNames.add(cleanNameKey(v.name));
    }
    for (const c of existingCandidates || []) {
      if (c.google_place_id) knownPlaceIds.add(String(c.google_place_id));
      knownNames.add(cleanNameKey(c.name));
    }

    const gapZones = CANONICAL_NEIGHBORHOODS.map((n) => ({
      ...n,
      count: counts.get(n.slug) || 0,
    }))
      .filter((n) => n.slug !== "sentrum" && n.count < 3)
      .sort((a, b) => a.count - b.count);

    // Shuffle slightly across the thinnest districts so repeated runs explore different areas
    const pool = gapZones.slice(0, 8);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const targetZones = pool.slice(0, 3);
    if (targetZones.length === 0) {
      targetZones.push({ slug: "gronland", label: "Grønland", count: counts.get("gronland") || 0 });
    }

    const searchBundles = [];
    for (const zone of targetZones) {
      const q = `independent bakery coffee street food sandwich ramen ${zone.label} Oslo`;
      const results = await serperSearch(env, q, 6);
      searchBundles.push({
        zone,
        snippets: results.map((r) => ({
          title: r.title,
          link: r.link,
          snippet: r.snippet,
        })),
      });
    }

    const existingList = (venues || []).map((v) => v.name).concat(
      (existingCandidates || []).map((c) => c.name)
    );

    const prompt = `You are the Oslo Spot Scout for Smakr, a dish-level street food, bakery, coffee, and casual counter-dining radar in Oslo.

Target underserved Oslo neighborhoods for this run (with current spot counts):
${targetZones.map((z) => `- ${z.label} (slug: ${z.slug}, currently ${z.count} spots)`).join("\n")}

Web search leads:
${JSON.stringify(searchBundles, null, 2)}

Do NOT suggest any of these already-live or already-staged spots:
${JSON.stringify(existingList)}

STRICT SMAKR TASTE FILTER (enforce ruthlessly):
1. REJECT any Oslo chain or multi-branch group (>3 locations): Stockfleths, Åpent Bakeri, Kaffebrenneriet, Baker Hansen, W.B. Samson, Godt Brød, Paradis Gelateria, Backstube, Espresso House, Joe & The Juice, Olivia, Egon, Peppes, Villa Paradiso, Burger King, McDonald's, KFC, Starbucks, Max Burger.
2. REJECT fine dining, white-tablecloth restaurants, sommelier spots, tasting menus, and pricey waterfront sit-down dinner spots ($$$/$$$$ or mains over ~250 kr).
3. ONLY pick independent counters, bakeries, micro-roasters, handhelds (smash burgers, slices, bao, tacos, falafel, sandwiches), ramen/dumpling spots, ice cream counters, and local pop-ups where a signature item costs ~45–200 kr.
4. ONLY propose spots actually physically located inside or bordering the exact target neighborhoods above (never pull in Grünerløkka or Sentrum places unless those are targeted).

Return JSON matching this exact structure:
{
  "spots": [
    {
      "name": "Exact venue name in Oslo",
      "neighborhood": "one of the target slugs",
      "category": "one of: ramen, pizza, bakery, coffee, cafe, burgers, tacos, sushi, kebabs, thai, indian, korean, vietnamese, mediterranean, dessert, brunch, popup, street_food",
      "is_popup": false,
      "summary": "Concrete 1-sentence factual description (no exclamation marks, no marketing fluff).",
      "why_smakr": "Short reason why this fits Smakr's casual dish radar.",
      "suggested_dishes": [
        { "name": "Specific dish name", "price_nok": 145, "category": "bakery" },
        { "name": "Second specific dish name", "price_nok": 58, "category": "coffee" }
      ],
      "source_url": "URL from search leads if available or null",
      "source_label": "Short source name like MeravOslo or Web"
    }
  ]
}
Return 4 to 5 distinct spots that strictly pass the taste filter.`;

    const ai = await callGeminiJson(env, prompt);
    const rawSpots = Array.isArray(ai?.spots) ? ai.spots : [];
    const targetZoneSlugs = new Set(targetZones.map((z) => z.slug));

    const inserted = [];
    const rejected = [];
    for (const spot of rawSpots) {
      if (!spot?.name) continue;
      if (OSLO_CHAIN_BLOCKLIST.test(spot.name)) {
        rejected.push({ name: spot.name, reason: "chain_blocklist" });
        continue;
      }
      if (knownNames.has(cleanNameKey(spot.name))) {
        rejected.push({ name: spot.name, reason: "already_known" });
        continue;
      }

      const place = await googlePlaceSearch(env, `${spot.name} Oslo Norway`);
      if (!place) {
        rejected.push({ name: spot.name, reason: "places_not_found" });
        continue;
      }

      const placeId = place.id || null;
      const lat = place.location?.latitude;
      const lng = place.location?.longitude;
      if (
        typeof lat !== "number" ||
        typeof lng !== "number" ||
        lat < 59.85 ||
        lat > 59.98 ||
        lng < 10.6 ||
        lng > 10.9
      ) {
        rejected.push({ name: spot.name, reason: "outside_oslo_bounds" });
        continue;
      }

      const resolvedName = place.displayName?.text || spot.name;
      if (OSLO_CHAIN_BLOCKLIST.test(resolvedName)) {
        rejected.push({ name: resolvedName, reason: "chain_blocklist" });
        continue;
      }
      if (place.priceLevel && REJECTED_PRICE_LEVELS.has(place.priceLevel)) {
        rejected.push({ name: resolvedName, reason: `price_level:${place.priceLevel}` });
        continue;
      }
      if ((placeId && knownPlaceIds.has(placeId)) || knownNames.has(cleanNameKey(resolvedName))) {
        rejected.push({ name: resolvedName, reason: "already_known" });
        continue;
      }

      // Always derive canonical district from verified Places lat/lng rather than trusting the LLM guess
      const areaSlug = inferNeighborhoodFromCoords(lat, lng);
      const areaCount = counts.get(areaSlug) || 0;
      if (!targetZoneSlugs.has(areaSlug) && areaCount >= 3) {
        rejected.push({
          name: resolvedName,
          reason: `district_drift:${areaSlug}(count=${areaCount})`,
        });
        continue;
      }
      const gapScore = Math.max(0, 5 - areaCount);

      if (dryRun) {
        if (placeId) knownPlaceIds.add(placeId);
        knownNames.add(cleanNameKey(resolvedName));
        inserted.push({
          name: resolvedName,
          neighborhood: areaSlug,
          priceLevel: place.priceLevel || "UNSPECIFIED",
          rating: place.rating || null,
          address: place.formattedAddress || null,
        });
        continue;
      }

      const photoUrls = await cachePlacePhotos(env, place, slugify(resolvedName), 4);

      const row = {
        name: resolvedName,
        neighborhood: areaSlug,
        address: place.formattedAddress || null,
        lat,
        lng,
        category: mapCategory(spot.category, place.primaryType),
        is_popup: Boolean(spot.is_popup),
        summary:
          spot.summary ||
          place.editorialSummary?.text ||
          `Independent food spot verified in ${areaSlug}, Oslo.`,
        why_smakr: spot.why_smakr || `Fills ${areaSlug} coverage gap on Smakr.`,
        source_url: spot.source_url || null,
        source_label: spot.source_label || "Web Search",
        google_maps_url: place.googleMapsUri || null,
        website_url: place.websiteUri || null,
        google_place_id: placeId,
        google_rating: typeof place.rating === "number" ? Number(place.rating.toFixed(2)) : null,
        google_review_count:
          typeof place.userRatingCount === "number" ? place.userRatingCount : null,
        photo_urls: photoUrls,
        suggested_dishes: Array.isArray(spot.suggested_dishes) ? spot.suggested_dishes.slice(0, 3) : [],
        neighborhood_gap_score: gapScore,
        status: "pending",
      };

      const saved = await supabaseFetch(env, "scout_candidates", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: row,
      });

      if (placeId) knownPlaceIds.add(placeId);
      knownNames.add(cleanNameKey(resolvedName));
      inserted.push(Array.isArray(saved) ? saved[0] : saved);
    }

    if (dryRun) {
      console.log(
        JSON.stringify(
          {
            job: "spot_scout_dry_run",
            targetZones: targetZones.map((z) => z.slug),
            leads: rawSpots.length,
            accepted: inserted,
            rejected,
          },
          null,
          2
        )
      );
      return;
    }

    const zoneNames = targetZones.map((z) => z.label).join(", ");
    await logAutomationRun(env, {
      job_name: "spot_scout",
      status: "ok",
      summary: `Scouted ${zoneNames}: staged ${inserted.length} new Oslo candidates (${rejected.length} filtered out).`,
      items_found: rawSpots.length,
      items_written: inserted.length,
      details: {
        targetZones: targetZones.map((z) => z.slug),
        stagedNames: inserted.map((s) => s?.name).filter(Boolean),
        rejected,
      },
      started_at: startedAt,
      finished_at: new Date().toISOString(),
    });

    console.log(
      JSON.stringify(
        {
          job: "spot_scout",
          zones: targetZones.map((z) => z.slug),
          leads: rawSpots.length,
          staged: inserted.length,
          names: inserted.map((s) => s?.name).filter(Boolean),
        },
        null,
        2
      )
    );
  } catch (err) {
    try {
      await logAutomationRun(env, {
        job_name: "spot_scout",
        status: "error",
        summary: err instanceof Error ? err.message : "Spot scout failed",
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

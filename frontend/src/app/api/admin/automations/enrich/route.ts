import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/app/api/admin/_auth";
import { ingestGooglePhotoToSupabase } from "@/lib/storage/ingestGooglePhoto";
import { generateAndUploadCustomIcon } from "@/lib/admin/createCustomSpotIcon";
import { matchSpotPhotosWithDecisions } from "@/lib/admin/decisionsVisionMatch";
import {
  scrapeOfficialWebsitePhotos,
  searchCleanWebDishImages,
} from "@/lib/admin/photoFallbackSources";
import type { PhotoVisionTag } from "@/lib/admin/imageSource";
import {
  readStagedCandidates,
  writeStagedCandidates,
} from "@/lib/admin/stagedCandidatesStore";
import { getSeedingLabReadyEmailHtml } from "@/lib/emails/templates";
import type {
  StagedCandidateSpot,
  StagedDishHighlight,
} from "@/app/api/admin/seeding-lab/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GOOGLE_API_KEY = process.env.GOOGLE_PLACES_API_KEY?.trim() || "";

interface ScoutCandidateRow {
  id: string;
  name: string;
  neighborhood: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  category: string;
  is_popup: boolean;
  summary: string | null;
  why_smakr: string | null;
  google_place_id: string | null;
  google_rating: number | null;
  google_review_count: number | null;
  instagram_url: string | null;
  website_url: string | null;
  photo_urls: string[] | null;
  suggested_dishes: Array<{ name: string; price_nok?: number | null; category?: string }> | null;
  reviewer_note: string | null;
  seeded_venue_id: string | null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 52);
}

function mapCategoryAndIcon(
  rawCat: string | null | undefined,
  spotName?: string | null,
  suggestedDishes?: Array<{ name?: string; category?: string }> | null
): {
  food_category: string;
  icon: string;
  spot_type: StagedCandidateSpot["spot_type"];
} {
  const c = (rawCat || "").trim().toLowerCase();
  const dishesText = Array.isArray(suggestedDishes)
    ? suggestedDishes.map((d) => `${d.name || ""} ${d.category || ""}`).join(" ")
    : "";
  const combined = `${spotName || ""} ${c} ${dishesText}`.toLowerCase();

  // Specific iconic dishes/specialties first so venues never get generic filter pins
  if (/gelato|isbar|sorbet|ice cream/.test(combined)) {
    return { food_category: "Dessert", icon: "gelato", spot_type: "cafe" };
  }
  if (/belgian waffle/.test(combined)) {
    return { food_category: "Dessert", icon: "belgian_waffle", spot_type: "cafe" };
  }
  if (/vaffel|waffle/.test(combined)) {
    return { food_category: "Dessert", icon: "waffle", spot_type: "cafe" };
  }
  if (/kanelbolle|cinnamon|kardemomme/.test(combined)) {
    return { food_category: "Bakery", icon: "kanelbolle", spot_type: "cafe" };
  }
  if (/croissant/.test(combined)) {
    return { food_category: "Bakery", icon: "croissant", spot_type: "cafe" };
  }
  if (/matcha/.test(combined)) {
    return { food_category: "Coffee", icon: "matcha", spot_type: "cafe" };
  }
  if (/cocoa|kakao|hot chocolate/.test(combined)) {
    return { food_category: "Coffee", icon: "hot_cocoa", spot_type: "cafe" };
  }
  if (/porridge|grøt|risgrøt/.test(combined)) {
    return { food_category: "Brunch", icon: "porridge", spot_type: "cafe" };
  }
  if (/acai|açaí/.test(combined)) {
    return { food_category: "Brunch", icon: "acai_bowl", spot_type: "cafe" };
  }
  if (/dumpling|gyoza|dim sum/.test(combined)) {
    return { food_category: "Ramen", icon: "dumplings", spot_type: "restaurant" };
  }
  if (/banh mi|bánh mì/.test(combined)) {
    return { food_category: "Vietnamese", icon: "banh_mi", spot_type: "restaurant" };
  }
  if (/falafel/.test(combined)) {
    return { food_category: "Kebabs", icon: "falafel", spot_type: "restaurant" };
  }

  const table: Record<
    string,
    { food_category: string; icon: string; spot_type: StagedCandidateSpot["spot_type"] }
  > = {
    bakery: { food_category: "Bakery", icon: "bakery", spot_type: "cafe" },
    coffee: { food_category: "Coffee", icon: "coffee", spot_type: "cafe" },
    cafe: { food_category: "Coffee", icon: "coffee", spot_type: "cafe" },
    dessert: { food_category: "Dessert", icon: "dessert", spot_type: "cafe" },
    ice_cream: { food_category: "Dessert", icon: "gelato", spot_type: "cafe" },
    ramen: { food_category: "Ramen", icon: "ramen", spot_type: "restaurant" },
    pizza: { food_category: "Pizza", icon: "pizza", spot_type: "restaurant" },
    burgers: { food_category: "Burgers", icon: "burger", spot_type: "restaurant" },
    burger: { food_category: "Burgers", icon: "burger", spot_type: "restaurant" },
    tacos: { food_category: "Tacos", icon: "tacos", spot_type: "restaurant" },
    sushi: { food_category: "Sushi", icon: "sushi", spot_type: "restaurant" },
    kebabs: { food_category: "Kebabs", icon: "kebab", spot_type: "restaurant" },
    thai: { food_category: "Thai", icon: "thai", spot_type: "restaurant" },
    indian: { food_category: "Indian", icon: "indian", spot_type: "restaurant" },
    korean: { food_category: "Korean", icon: "korean", spot_type: "restaurant" },
    vietnamese: { food_category: "Vietnamese", icon: "vietnamese", spot_type: "restaurant" },
    mediterranean: { food_category: "Mediterranean", icon: "mediterranean", spot_type: "restaurant" },
    brunch: { food_category: "Brunch", icon: "brunch", spot_type: "cafe" },
    popup: { food_category: "Pop-Up", icon: "popup", spot_type: "popup" },
    street_food: { food_category: "Street Food", icon: "street_food", spot_type: "restaurant" },
  };
  return table[c] || { food_category: "Coffee", icon: "coffee", spot_type: "restaurant" };
}

function mapPriceLevel(raw: unknown): "$" | "$$" | "$$$" | undefined {
  if (raw === "PRICE_LEVEL_INEXPENSIVE") return "$";
  if (raw === "PRICE_LEVEL_MODERATE") return "$$";
  if (raw === "PRICE_LEVEL_EXPENSIVE" || raw === "PRICE_LEVEL_VERY_EXPENSIVE") return "$$$";
  return "$$";
}

function parseWeekdayDescriptions(descriptions: unknown): {
  opening_hours: Record<string, string>;
  opening_hours_text: string;
} {
  const dayMap: Record<string, string> = {
    monday: "mon",
    tuesday: "tue",
    wednesday: "wed",
    thursday: "thu",
    friday: "fri",
    saturday: "sat",
    sunday: "sun",
  };
  const opening_hours: Record<string, string> = {};
  const list = Array.isArray(descriptions) ? descriptions : [];

  for (const rawLine of list) {
    const line = String(rawLine || "").trim();
    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;
    const dayKey = dayMap[line.slice(0, colonIdx).trim().toLowerCase()];
    if (!dayKey) continue;
    const hoursRaw = line.slice(colonIdx + 1).trim();
    if (/closed/i.test(hoursRaw)) {
      opening_hours[dayKey] = "closed";
    } else if (/24 hours/i.test(hoursRaw)) {
      opening_hours[dayKey] = "00:00-23:59";
    } else {
      opening_hours[dayKey] = hoursRaw.replace(/\s*[–—]\s*/g, "-");
    }
  }

  return {
    opening_hours,
    opening_hours_text: list.map((l) => String(l)).join(" · ").slice(0, 240),
  };
}

async function fetchFullPlaceDetails(placeId: string | null, fallbackQuery: string) {
  if (!GOOGLE_API_KEY) return null;

  if (placeId) {
    try {
      const res = await fetch(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
        {
          headers: {
            "X-Goog-Api-Key": GOOGLE_API_KEY,
            "X-Goog-FieldMask":
              "id,displayName,formattedAddress,location,rating,userRatingCount,googleMapsUri,websiteUri,photos,primaryType,priceLevel,regularOpeningHours,editorialSummary",
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fall back to searchText below
    }
  }

  try {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "X-Goog-Api-Key": GOOGLE_API_KEY,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri,places.websiteUri,places.photos,places.primaryType,places.priceLevel,places.regularOpeningHours,places.editorialSummary",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        textQuery: fallbackQuery,
        languageCode: "en",
        regionCode: "NO",
        locationBias: {
          circle: {
            center: { latitude: 59.9139, longitude: 10.7522 },
            radius: 12000,
          },
        },
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.places) && data.places[0] ? data.places[0] : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient, userId } = auth;

  try {
    const body = (await req.json().catch(() => ({}))) as {
      candidateId?: string;
      sendEmail?: boolean;
      customIconCandidateIds?: string[];
    };
    const candidateId = typeof body.candidateId === "string" ? body.candidateId.trim() : "";
    const customIconSet = new Set(
      Array.isArray(body.customIconCandidateIds)
        ? body.customIconCandidateIds.map((id) => String(id).trim())
        : []
    );

    let query = adminClient
      .from("scout_candidates")
      .select(
        "id, name, neighborhood, address, lat, lng, category, is_popup, summary, why_smakr, google_place_id, google_rating, google_review_count, instagram_url, website_url, photo_urls, suggested_dishes, reviewer_note, seeded_venue_id"
      );

    if (candidateId) {
      query = query.eq("id", candidateId);
    } else {
      query = query.eq("status", "approved");
    }

    const { data: rows, error: queryErr } = await query;
    if (queryErr) {
      return NextResponse.json({ error: queryErr.message }, { status: 500 });
    }

    const candidatesToProcess = ((rows || []) as ScoutCandidateRow[]).filter((row) =>
      candidateId
        ? true
        : !row.seeded_venue_id || !String(row.seeded_venue_id).startsWith("seeding-lab:")
    );

    if (candidatesToProcess.length === 0) {
      return NextResponse.json({
        enrichedCount: 0,
        emailSent: false,
        spots: [],
        message: "All approved Spot Scout candidates are already in Seeding Lab.",
      });
    }

    const existingStaged = await readStagedCandidates(adminClient);
    const nextStaged = [...existingStaged];
    const enrichedSummary: Array<{
      id: string;
      candidateId: string;
      name: string;
      neighborhood: string;
      category: string;
      photoUrl: string | null;
      photoCount: number;
      dishCount: number;
      autoMatchedDishes: number;
      webFallbackDishes: number;
      hasHours: boolean;
    }> = [];

    for (const c of candidatesToProcess) {
      const place = await fetchFullPlaceDetails(c.google_place_id, `${c.name} Oslo Norway`);
      const resolvedName = String(place?.displayName?.text || c.name);
      const resolvedPlaceId = String(place?.id || c.google_place_id || "");
      const lat =
        typeof place?.location?.latitude === "number" ? place.location.latitude : c.lat ?? 59.9139;
      const lng =
        typeof place?.location?.longitude === "number" ? place.location.longitude : c.lng ?? 10.7522;
      const address = String(place?.formattedAddress || c.address || "Oslo, Norway");

      const photoNames: string[] = Array.isArray(place?.photos)
        ? place.photos
            .slice(0, 10)
            .map((p: { name?: string }) => p?.name)
            .filter((n: unknown): n is string => typeof n === "string" && n.startsWith("places/"))
        : [];

      const cachedUrls: string[] = [];
      for (const ref of photoNames) {
        const cdnUrl = await ingestGooglePhotoToSupabase(ref, "google-cache");
        if (cdnUrl && cdnUrl.startsWith("http")) cachedUrls.push(cdnUrl);
      }

      const fallbackUrls = Array.isArray(c.photo_urls)
        ? c.photo_urls.filter((u): u is string => typeof u === "string" && u.startsWith("http"))
        : [];

      let finalPhotos = Array.from(new Set([...cachedUrls, ...fallbackUrls])).slice(0, 10);
      const { opening_hours, opening_hours_text } = parseWeekdayDescriptions(
        place?.regularOpeningHours?.weekdayDescriptions
      );

      const suggestedDishesRaw = Array.isArray(c.suggested_dishes) ? c.suggested_dishes : [];
      const { food_category, icon: mappedIcon, spot_type } = mapCategoryAndIcon(
        c.category,
        resolvedName,
        suggestedDishesRaw
      );
      const resolvedSpotType: StagedCandidateSpot["spot_type"] = c.is_popup ? "popup" : spot_type;

      const existingIdx = nextStaged.findIndex(
        (s) =>
          s.scout_candidate_id === c.id ||
          (resolvedPlaceId && s.google_place_id === resolvedPlaceId)
      );

      const stagedId =
        existingIdx >= 0
          ? nextStaged[existingIdx].id
          : `auto-${slugify(resolvedName)}-${c.id.slice(0, 6)}`;

      const baseDishes: StagedDishHighlight[] = suggestedDishesRaw
        .filter((d) => d?.name)
        .slice(0, 4)
        .map((d, idx) => ({
          id: `${stagedId}-dish-${idx + 1}`,
          dish_name: String(d.name).trim(),
          category: d.category ? String(d.category) : food_category,
          price_nok: typeof d.price_nok === "number" ? d.price_nok : null,
          dish_image: "",
          is_verified_food_photo: false,
          review_text: "",
          taste_tags: [],
        }));

      const dishHighlights: StagedDishHighlight[] =
        existingIdx >= 0 && (nextStaged[existingIdx].dish_highlights?.length || 0) > 0
          ? nextStaged[existingIdx].dish_highlights.map((d) => ({ ...d }))
          : baseDishes;

      const websiteUri = String(place?.websiteUri || c.website_url || "") || undefined;
      let chosenCoverUrl = existingIdx >= 0 ? nextStaged[existingIdx].cover_image_url || "" : "";
      const photoTags: Record<string, PhotoVisionTag> = {
        ...(existingIdx >= 0 ? nextStaged[existingIdx].photo_vision_tags || {} : {}),
      };
      let firstFoodPhotoUrl: string | undefined;
      let autoMatchedDishes = 0;
      let webFallbackDishes = 0;

      // Copyright-safe 3-tier Decisions API photo triage & dish matching waterfall:
      // Tier 1: Google Maps photos -> Tier 2: Official venue website -> Tier 3: Clean Web fallback (flagged)
      try {
        if (finalPhotos.length > 0) {
          const tier1 = await matchSpotPhotosWithDecisions({
            spotName: resolvedName,
            dishes: dishHighlights,
            candidatePhotos: finalPhotos,
            origin: req.nextUrl.origin,
            photoSourceHint: "google",
            minMatchProb: 0.58,
            maxPhotos: 10,
          });
          Object.assign(photoTags, tier1.photoTags);
          if (!chosenCoverUrl && tier1.recommendedCover.url) {
            chosenCoverUrl = tier1.recommendedCover.url;
          }
          firstFoodPhotoUrl = tier1.foodUrls[0];
          const cleanOrder = Array.from(
            new Set([
              ...tier1.rankedGalleryUrls,
              ...tier1.venueVibeUrls,
              ...tier1.foodUrls,
              ...finalPhotos,
            ])
          ).slice(0, 12);
          finalPhotos = cleanOrder;

          for (const m of tier1.matches) {
            if (!m.matched_url || m.confidence < 58) continue;
            const target = dishHighlights.find((d) => d.id === m.dish_id);
            if (!target || target.dish_image) continue;
            target.dish_image = m.matched_url;
            target.image_source = "google";
            target.vision_confidence = m.confidence;
            target.vision_reason = m.visual_reason;
            target.is_verified_food_photo = m.confidence >= 78;
            autoMatchedDishes++;
          }
        }

        const missingAfterTier1 = dishHighlights.filter((d) => !d.dish_image);
        if (missingAfterTier1.length > 0 && websiteUri) {
          const sitePhotos = await scrapeOfficialWebsitePhotos(websiteUri, 8);
          if (sitePhotos.length > 0) {
            const tier2 = await matchSpotPhotosWithDecisions({
              spotName: resolvedName,
              dishes: missingAfterTier1,
              candidatePhotos: sitePhotos,
              origin: req.nextUrl.origin,
              photoSourceHint: "website",
              minMatchProb: 0.62,
              maxPhotos: 8,
            });
            for (const u of [...tier2.foodUrls, ...tier2.venueVibeUrls]) {
              if (tier2.photoTags[u]) photoTags[u] = tier2.photoTags[u];
              if (!finalPhotos.includes(u)) finalPhotos.push(u);
            }
            if (!firstFoodPhotoUrl && tier2.foodUrls[0]) {
              firstFoodPhotoUrl = tier2.foodUrls[0];
            }
            if (!chosenCoverUrl && tier2.recommendedCover.url) {
              chosenCoverUrl = tier2.recommendedCover.url;
            }
            for (const m of tier2.matches) {
              if (!m.matched_url || m.confidence < 62) continue;
              const target = dishHighlights.find((d) => d.id === m.dish_id);
              if (!target || target.dish_image) continue;
              target.dish_image = m.matched_url;
              target.image_source = "website";
              target.source_url = m.matched_url;
              target.vision_confidence = m.confidence;
              target.vision_reason = m.visual_reason;
              target.is_verified_food_photo = m.confidence >= 80;
              autoMatchedDishes++;
            }
          }
        }

        const missingAfterTier2 = dishHighlights.filter((d) => !d.dish_image).slice(0, 3);
        for (const dish of missingAfterTier2) {
          const webCandidates = await searchCleanWebDishImages(resolvedName, dish.dish_name, 4);
          if (webCandidates.length === 0) continue;
          const tier3 = await matchSpotPhotosWithDecisions({
            spotName: resolvedName,
            dishes: [dish],
            candidatePhotos: webCandidates,
            origin: req.nextUrl.origin,
            photoSourceHint: "web_search",
            minMatchProb: 0.72,
            maxPhotos: 4,
          });
          const m = tier3.matches[0];
          if (m?.matched_url && m.confidence >= 72) {
            dish.dish_image = m.matched_url;
            dish.image_source = "web_search";
            dish.source_url = m.matched_url;
            dish.vision_confidence = m.confidence;
            dish.vision_reason = `Web fallback (verify copyright) · ${m.visual_reason}`;
            dish.is_verified_food_photo = false;
            if (tier3.photoTags[m.matched_url]) {
              photoTags[m.matched_url] = tier3.photoTags[m.matched_url];
            }
            if (!finalPhotos.includes(m.matched_url)) {
              finalPhotos.push(m.matched_url);
            }
            webFallbackDishes++;
          }
        }
      } catch (err) {
        console.warn(
          "[automations/enrich] Decisions auto-match skipped:",
          err instanceof Error ? err.message : err
        );
      }

      if (!chosenCoverUrl) {
        chosenCoverUrl = finalPhotos[0] || "";
      }

      let icon = mappedIcon;
      if (customIconSet.has(c.id)) {
        const iconRefUrl =
          dishHighlights.find((d) => d.dish_image)?.dish_image ||
          firstFoodPhotoUrl ||
          chosenCoverUrl ||
          finalPhotos[0];
        try {
          const generated = await generateAndUploadCustomIcon({
            spotName: resolvedName,
            dishName: dishHighlights[0]?.dish_name || suggestedDishesRaw[0]?.name || resolvedName,
            referenceImageUrl: iconRefUrl,
            slug: resolvedName,
          });
          if (generated.iconUrl) icon = generated.iconUrl;
        } catch {
          // Keep accurate mapped fallback icon if custom generation fails
        }
      }

      const stagedSpot: StagedCandidateSpot = {
        ...(existingIdx >= 0 ? nextStaged[existingIdx] : {}),
        id: stagedId,
        name: resolvedName,
        address,
        neighborhood: c.neighborhood || "sentrum",
        latitude: lat,
        longitude: lng,
        food_category,
        icon,
        spot_type: resolvedSpotType,
        cover_image_url: chosenCoverUrl,
        place_photos: finalPhotos.slice(0, 12),
        candidate_photos: finalPhotos.slice(0, 14),
        photo_vision_tags: Object.keys(photoTags).length > 0 ? photoTags : undefined,
        google_place_id: resolvedPlaceId || undefined,
        google_rating:
          typeof place?.rating === "number"
            ? Number(place.rating.toFixed(2))
            : c.google_rating ?? null,
        google_reviews_count:
          typeof place?.userRatingCount === "number"
            ? place.userRatingCount
            : c.google_review_count ?? undefined,
        price_level: mapPriceLevel(place?.priceLevel),
        signature_dish: dishHighlights[0]?.dish_name || undefined,
        why_curated: c.why_smakr || c.summary || `Scouted for ${c.neighborhood} on Smakr.`,
        verification_status:
          existingIdx >= 0 ? nextStaged[existingIdx].verification_status : "pending",
        notes: c.reviewer_note || undefined,
        instagram_url: c.instagram_url || undefined,
        website_uri: websiteUri,
        opening_hours_text: opening_hours_text || undefined,
        opening_hours: Object.keys(opening_hours).length > 0 ? opening_hours : undefined,
        dish_highlights: dishHighlights,
        source: "automations",
        scout_candidate_id: c.id,
      };

      if (existingIdx >= 0) {
        nextStaged[existingIdx] = stagedSpot;
      } else {
        nextStaged.unshift(stagedSpot);
      }

      await adminClient
        .from("scout_candidates")
        .update({
          seeded_venue_id: `seeding-lab:${stagedId}`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", c.id);

      enrichedSummary.push({
        id: stagedId,
        candidateId: c.id,
        name: resolvedName,
        neighborhood: stagedSpot.neighborhood,
        category: food_category,
        photoUrl: chosenCoverUrl || finalPhotos[0] || null,
        photoCount: finalPhotos.length,
        dishCount: stagedSpot.dish_highlights.length,
        autoMatchedDishes,
        webFallbackDishes,
        hasHours: Object.keys(opening_hours).length > 0,
      });
    }

    await writeStagedCandidates(adminClient, nextStaged);
    revalidatePath("/admin/seeding-lab");

    await adminClient.from("automation_runs").insert({
      job_name: "spot_enrich_to_lab",
      status: "ok",
      summary: `Enriched ${enrichedSummary.length} approved spot(s) into Seeding Lab.`,
      items_found: candidatesToProcess.length,
      items_written: enrichedSummary.length,
      details: {
        spots: enrichedSummary.map((s) => ({
          id: s.id,
          name: s.name,
          photos: s.photoCount,
          dishes: s.dishCount,
          autoMatchedDishes: s.autoMatchedDishes,
          webFallbackDishes: s.webFallbackDishes,
        })),
      },
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
    });

    let emailSent = false;
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (enrichedSummary.length > 0 && body.sendEmail !== false && resendKey) {
      const { data: userData } = await adminClient.auth.admin.getUserById(userId);
      const adminEmail = userData?.user?.email?.trim();
      if (adminEmail) {
        const origin = req.nextUrl.origin || "https://www.smakr.no";
        const assetBase = origin.includes("localhost") ? "https://www.smakr.no" : origin;
        const labUrl = `${origin}/admin/seeding-lab?from=automations&queue=automations`;
        const html = getSeedingLabReadyEmailHtml({
          spots: enrichedSummary,
          labUrl,
          assetBase,
        });
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Smakr Oslo <noreply@smakr.no>",
            to: [adminEmail],
            subject: `Smakr Seeding Lab: ${enrichedSummary.length} enriched spot${enrichedSummary.length === 1 ? "" : "s"} ready for review`,
            html,
          }),
        });
        emailSent = resendRes.ok;
      }
    }

    return NextResponse.json({
      enrichedCount: enrichedSummary.length,
      emailSent,
      spots: enrichedSummary,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to enrich spots." },
      { status: 500 }
    );
  }
}

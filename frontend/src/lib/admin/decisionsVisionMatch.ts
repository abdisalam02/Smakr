import fs from "fs";
import path from "path";
import dns from "dns/promises";
import net from "net";
import sharp from "sharp";
import {
  isDeliveryAppImageUrl,
  type DishImageSource,
  type PhotoVisionBucket,
  type PhotoVisionTag,
} from "./imageSource";

const DECISION_MODELS = ["gemini-decision-2", "gemini-decision-1"] as const;
const MAX_DISH_QUESTIONS = 8;
const FETCH_CONCURRENCY = 4;
const DECISION_CONCURRENCY = 5;

export interface DecisionInputDish {
  id: string;
  dish_name: string;
  category?: string;
  review_text?: string;
  menu_description?: string | null;
}

export interface DecisionDishMatchItem {
  dish_id: string;
  matched_index: number | null;
  matched_url: string | null;
  confidence: number;
  visual_reason: string;
}

export interface EvaluatedPhotoDecision {
  index: number;
  url: string;
  bucket: PhotoVisionBucket;
  bucketConfidence: number;
  coverScore: number;
  watermarkProb: number;
  dishProbs: Record<string, number>;
}

export interface SpotPhotoDecisionSummary {
  matches: DecisionDishMatchItem[];
  foodIndices: number[];
  venueVibeIndices: number[];
  junkIndices: number[];
  nonFoodIndices: number[];
  recommendedCover: {
    index: number | null;
    url: string | null;
    reason: string;
  };
  rankedGalleryIndices: number[];
  rankedGalleryUrls: string[];
  foodUrls: string[];
  venueVibeUrls: string[];
  junkUrls: string[];
  photoDescriptions: Record<number, string>;
  photoTags: Record<string, PhotoVisionTag>;
  evaluatedPhotos: string[];
  skippedDeliveryCount: number;
  modelUsed: string;
  evaluations: EvaluatedPhotoDecision[];
}

export function resolveGeminiApiKey(): string {
  const fromEnv =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "";
  if (fromEnv.trim()) return fromEnv.trim();
  try {
    for (const candidate of [
      path.join(process.cwd(), ".env.local"),
      path.join(process.cwd(), "frontend", ".env.local"),
    ]) {
      if (!fs.existsSync(candidate)) continue;
      const content = fs.readFileSync(candidate, "utf8");
      const match =
        content.match(/^GEMINI_API_KEY=(.+)$/m) ||
        content.match(/^GOOGLE_GENERATIVE_AI_API_KEY=(.+)$/m);
      if (match?.[1]) {
        return match[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    // ignore read errors
  }
  return "";
}

function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split(".").map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (lower.startsWith("::ffff:")) {
      const mapped = lower.slice("::ffff:".length);
      if (net.isIP(mapped) === 4) return isPrivateIp(mapped);
    }
    return false;
  }
  return true;
}

async function isSafePublicImageUrl(rawUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "[::1]"
    ) {
      return false;
    }
    if (net.isIP(host)) return !isPrivateIp(host);
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) return false;
    return records.every((rec) => !isPrivateIp(rec.address));
  } catch {
    return false;
  }
}

function resolveLocalPublicFile(relUrl: string): string | null {
  const cleanRel = relUrl.replace(/^\//, "");
  const p1 = path.join(process.cwd(), "public", cleanRel);
  if (fs.existsSync(p1)) return p1;
  const p2 = path.join(process.cwd(), "frontend", "public", cleanRel);
  if (fs.existsSync(p2)) return p2;
  return null;
}

function extractGooglePhotoRef(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("places/")) return trimmed;
  if (trimmed.includes("/api/places/photos")) {
    try {
      const parsed = new URL(trimmed, "http://localhost");
      const ref = parsed.searchParams.get("ref");
      if (ref && ref.startsWith("places/")) return ref;
    } catch {
      return null;
    }
  }
  return null;
}

async function fetchResizedThumbnailBase64(
  rawUrl: string,
  origin?: string
): Promise<{ url: string; base64: string } | null> {
  try {
    let rawBuffer: Buffer | null = null;
    const trimmed = rawUrl.trim();
    const googleRef = extractGooglePhotoRef(trimmed);

    if (googleRef) {
      const googleKey = process.env.GOOGLE_PLACES_API_KEY?.trim() || "";
      if (!googleKey) return null;
      const mediaUrl = `https://places.googleapis.com/v1/${googleRef}/media?maxWidthPx=480&key=${googleKey}`;
      const res = await fetch(mediaUrl, {
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      rawBuffer = Buffer.from(await res.arrayBuffer());
    } else if (trimmed.startsWith("/")) {
      const localPath = resolveLocalPublicFile(trimmed);
      if (localPath) {
        rawBuffer = fs.readFileSync(localPath);
      } else if (origin) {
        const res = await fetch(`${origin}${trimmed}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return null;
        rawBuffer = Buffer.from(await res.arrayBuffer());
      } else {
        return null;
      }
    } else if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      if (!(await isSafePublicImageUrl(trimmed))) return null;
      const res = await fetch(trimmed, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "image/webp,image/apng,image/*,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 10 * 1024 * 1024) return null;
      rawBuffer = buf;
    } else {
      return null;
    }

    if (!rawBuffer || rawBuffer.length === 0) return null;

    const thumbBuffer = await sharp(rawBuffer)
      .rotate()
      .resize({ width: 384, withoutEnlargement: true })
      .jpeg({ quality: 75 })
      .toBuffer();

    return { url: trimmed, base64: thumbBuffer.toString("base64") };
  } catch {
    return null;
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runNext() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runNext());
  await Promise.all(runners);
  return results;
}

interface DecisionsApiResponse {
  answers?: Record<
    string,
    {
      type?: "choice" | "noul" | "score";
      choice?: string;
      confidence?: number;
      noul?: number;
      score?: number;
      probabilities?: Record<string, number>;
    }
  >;
}

function cleanVisualDishHint(dish: DecisionInputDish): string {
  const raw = [dish.category, dish.menu_description, dish.review_text]
    .filter(Boolean)
    .join(" · ");
  return raw
    .replace(/glutenfri[^.!?]*[.!?]?/gi, "")
    .replace(/allergen[^.!?]*[.!?]?/gi, "")
    .replace(/kan inneholde[^.!?]*[.!?]?/gi, "")
    .replace(/\b\d+\s*(?:kr|nok)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export async function evaluatePhotoWithDecisions(options: {
  apiKey: string;
  imageBase64: string;
  mimeType?: string;
  spotName: string;
  dishes: DecisionInputDish[];
}): Promise<{
  bucket: PhotoVisionBucket;
  bucketConfidence: number;
  coverScore: number;
  watermarkProb: number;
  dishProbs: Record<string, number>;
  modelUsed: string;
}> {
  const { apiKey, imageBase64, mimeType = "image/jpeg", spotName, dishes } = options;
  const activeDishes = dishes.slice(0, MAX_DISH_QUESTIONS);

  const questions: Record<string, unknown> = {
    bucket: {
      type: "choice",
      instructions: `Classify this photo for "${spotName}" in Smakr Oslo.`,
      criteria: {
        food: "Clear photo of plated food, pastry, gelato, baked item, sandwich, bowl, or drink.",
        venue_vibe:
          "Recognizable storefront entrance, exterior signage/logo, counter, or dining interior.",
        junk: "Blurry or dark frame, paper receipt, printed menu text close-up, street parking, or clutter.",
      },
    },
    cover_quality: {
      type: "score",
      instructions: "How clean and appetizing is this photo as a restaurant card hero cover?",
      criteria: ["Poor", "Okay", "Good", "Hero"],
    },
    has_watermark: {
      type: "noul",
      instructions:
        "Does this photo show a stock photo watermark, Wolt or Foodora branding, or heavy promotional text overlay?",
    },
  };

  activeDishes.forEach((dish, i) => {
    const hint = cleanVisualDishHint(dish);
    questions[`dish_${i}`] = {
      type: "noul",
      instructions: `Is this a good visual food-photo match for "${dish.dish_name}"${hint ? ` (${hint})` : ""}? Judge by visible dish type, form, base/sauce, and toppings; ignore unseeable details like allergens, exact spice fermentation, or cheese brand.`,
    };
  });

  const payload = JSON.stringify({
    model: DECISION_MODELS[0],
    input: [
      {
        type: "text",
        text: `Evaluate this image for Smakr Oslo venue "${spotName}".`,
      },
      {
        type: "image",
        mime_type: mimeType,
        data: imageBase64,
      },
    ],
    questions,
  });

  let lastError = "Gemini Decisions API request failed";
  for (const model of DECISION_MODELS) {
    try {
      const bodyStr =
        model === DECISION_MODELS[0]
          ? payload
          : JSON.stringify({ ...JSON.parse(payload), model });
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/decisions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: bodyStr,
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        lastError = `${model} HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`;
        continue;
      }

      const json = (await res.json()) as DecisionsApiResponse;
      const answers = json.answers || {};
      const bucketAns = answers.bucket;
      const rawBucket = String(bucketAns?.choice || "junk").toLowerCase();
      const bucket: PhotoVisionBucket =
        rawBucket === "food"
          ? "food"
          : rawBucket === "venue_vibe"
          ? "venue_vibe"
          : "junk";

      const bucketConfidence = Number(bucketAns?.confidence || 0);
      const coverScore = Number(answers.cover_quality?.score || 0);
      const watermarkProb = Number(answers.has_watermark?.noul || 0);

      const dishProbs: Record<string, number> = {};
      activeDishes.forEach((dish, i) => {
        dishProbs[dish.id] = Number(answers[`dish_${i}`]?.noul || 0);
      });

      return {
        bucket: watermarkProb >= 0.45 ? "junk" : bucket,
        bucketConfidence,
        coverScore,
        watermarkProb,
        dishProbs,
        modelUsed: model,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(lastError);
}

export async function matchSpotPhotosWithDecisions(options: {
  spotName: string;
  dishes: DecisionInputDish[];
  candidatePhotos: string[];
  origin?: string;
  apiKey?: string;
  photoSourceHint?: DishImageSource;
  minMatchProb?: number;
  maxPhotos?: number;
}): Promise<SpotPhotoDecisionSummary> {
  const {
    spotName,
    dishes,
    candidatePhotos,
    origin,
    photoSourceHint,
    minMatchProb = 0.58,
    maxPhotos = 16,
  } = options;

  const apiKey = (options.apiKey || resolveGeminiApiKey()).trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment.");
  }

  const dedupedSafe: string[] = [];
  let skippedDeliveryCount = 0;
  const seen = new Set<string>();
  for (const raw of candidatePhotos) {
    const trimmed = (raw || "").trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    if (isDeliveryAppImageUrl(trimmed)) {
      skippedDeliveryCount++;
      continue;
    }
    dedupedSafe.push(trimmed);
  }

  const toEvaluate = dedupedSafe.slice(0, maxPhotos);
  const fetched = await mapWithConcurrency(toEvaluate, FETCH_CONCURRENCY, (url) =>
    fetchResizedThumbnailBase64(url, origin)
  );
  const validThumbs = fetched.filter(
    (item): item is { url: string; base64: string } => item !== null
  );

  if (validThumbs.length === 0) {
    return {
      matches: dishes.map((d) => ({
        dish_id: d.id,
        matched_index: null,
        matched_url: null,
        confidence: 0,
        visual_reason: "No downloadable photos to evaluate.",
      })),
      foodIndices: [],
      venueVibeIndices: [],
      junkIndices: [],
      nonFoodIndices: [],
      recommendedCover: { index: null, url: null, reason: "No usable photos." },
      rankedGalleryIndices: [],
      rankedGalleryUrls: [],
      foodUrls: [],
      venueVibeUrls: [],
      junkUrls: [],
      photoDescriptions: {},
      photoTags: {},
      evaluatedPhotos: [],
      skippedDeliveryCount,
      modelUsed: DECISION_MODELS[0],
      evaluations: [],
    };
  }

  let modelUsed: string = DECISION_MODELS[0];
  const evalResults = await mapWithConcurrency(
    validThumbs.map((item, index) => ({ ...item, index })),
    DECISION_CONCURRENCY,
    async (item): Promise<EvaluatedPhotoDecision> => {
      const res = await evaluatePhotoWithDecisions({
        apiKey,
        imageBase64: item.base64,
        spotName,
        dishes,
      });
      modelUsed = res.modelUsed;
      return {
        index: item.index,
        url: item.url,
        bucket: res.bucket,
        bucketConfidence: res.bucketConfidence,
        coverScore: res.coverScore,
        watermarkProb: res.watermarkProb,
        dishProbs: res.dishProbs,
      };
    }
  );

  const evaluatedPhotos = validThumbs.map((t) => t.url);
  const foodIndices: number[] = [];
  const venueVibeIndices: number[] = [];
  const junkIndices: number[] = [];
  const photoDescriptions: Record<number, string> = {};
  const photoTags: Record<string, PhotoVisionTag> = {};

  for (const ev of evalResults) {
    if (ev.bucket === "food") foodIndices.push(ev.index);
    else if (ev.bucket === "venue_vibe") venueVibeIndices.push(ev.index);
    else junkIndices.push(ev.index);

    const scoreLabel =
      ev.coverScore >= 2.3 ? "Hero" : ev.coverScore >= 1.6 ? "Good" : "Standard";
    const desc =
      ev.watermarkProb >= 0.45
        ? `Skipped watermark/delivery graphic (${Math.round(ev.watermarkProb * 100)}%)`
        : `${scoreLabel} ${ev.bucket === "venue_vibe" ? "venue shot" : ev.bucket === "food" ? "food closeup" : "low-utility shot"} (${Math.round(ev.bucketConfidence * 100)}%)`;

    photoDescriptions[ev.index] = desc;
    photoTags[ev.url] = {
      bucket: ev.bucket,
      description: desc,
      ...(photoSourceHint ? { source: photoSourceHint } : {}),
    };
  }

  // Greedy bipartite dish matching strictly across "food" photos
  const pairs: Array<{ dish: DecisionInputDish; ev: EvaluatedPhotoDecision; prob: number }> = [];
  for (const dish of dishes) {
    for (const ev of evalResults) {
      if (ev.bucket !== "food") continue;
      const prob = ev.dishProbs[dish.id] ?? 0;
      if (prob >= minMatchProb) {
        pairs.push({ dish, ev, prob });
      }
    }
  }
  pairs.sort((a, b) => b.prob - a.prob);

  const assignedDishes = new Set<string>();
  const usedFoodIndices = new Set<number>();
  const matchesByDishId = new Map<string, DecisionDishMatchItem>();

  for (const pair of pairs) {
    if (assignedDishes.has(pair.dish.id)) continue;
    if (usedFoodIndices.has(pair.ev.index) && foodIndices.length > 1) continue;

    assignedDishes.add(pair.dish.id);
    usedFoodIndices.add(pair.ev.index);
    const pct = Math.max(0, Math.min(100, Math.round(pair.prob * 100)));
    matchesByDishId.set(pair.dish.id, {
      dish_id: pair.dish.id,
      matched_index: pair.ev.index,
      matched_url: pair.ev.url,
      confidence: pct,
      visual_reason: `Decisions API (${pct}% match for ${pair.dish.dish_name})`,
    });
  }

  const matches: DecisionDishMatchItem[] = dishes.map((dish) => {
    const found = matchesByDishId.get(dish.id);
    if (found) return found;
    return {
      dish_id: dish.id,
      matched_index: null,
      matched_url: null,
      confidence: 0,
      visual_reason: "No clear dish photo above threshold in pool.",
    };
  });

  // Recommend best non-junk cover (slight priority to clean venue_vibe storefront/interior shots)
  const cleanPhotos = evalResults.filter((ev) => ev.bucket !== "junk");
  const coverRanked = [...cleanPhotos].sort((a, b) => {
    const scoreA = a.coverScore + (a.bucket === "venue_vibe" && a.coverScore >= 1.6 ? 0.25 : 0);
    const scoreB = b.coverScore + (b.bucket === "venue_vibe" && b.coverScore >= 1.6 ? 0.25 : 0);
    return scoreB - scoreA;
  });
  const bestCover = coverRanked[0] || evalResults[0] || null;
  const recommendedCover = {
    index: bestCover ? bestCover.index : null,
    url: bestCover ? bestCover.url : null,
    reason: bestCover
      ? bestCover.bucket === "venue_vibe"
        ? `Clean storefront/interior hero shot (score ${bestCover.coverScore.toFixed(1)}/3).`
        : `Crispest hero photo available (score ${bestCover.coverScore.toFixed(1)}/3).`
      : "No suitable cover image found.",
  };

  // Ranked gallery: top 6 non-junk photos sorted by coverScore
  const rankedGalleryIndices = [...cleanPhotos]
    .sort((a, b) => b.coverScore - a.coverScore)
    .slice(0, 6)
    .map((ev) => ev.index);

  return {
    matches,
    foodIndices,
    venueVibeIndices,
    junkIndices,
    nonFoodIndices: junkIndices,
    recommendedCover,
    rankedGalleryIndices,
    rankedGalleryUrls: rankedGalleryIndices.map((i) => evaluatedPhotos[i]),
    foodUrls: foodIndices.map((i) => evaluatedPhotos[i]),
    venueVibeUrls: venueVibeIndices.map((i) => evaluatedPhotos[i]),
    junkUrls: junkIndices.map((i) => evaluatedPhotos[i]),
    photoDescriptions,
    photoTags,
    evaluatedPhotos,
    skippedDeliveryCount,
    modelUsed,
    evaluations: evalResults,
  };
}

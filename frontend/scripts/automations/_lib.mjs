import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const FRONTEND_DIR = path.resolve(__dirname, "../..");
export const ENV_PATH = path.join(FRONTEND_DIR, ".env.local");

export const CANONICAL_NEIGHBORHOODS = [
  { slug: "sentrum", label: "Sentrum", lat: 59.9130, lng: 10.7420 },
  { slug: "grunerlokka", label: "Grünerløkka", lat: 59.9225, lng: 10.7585 },
  { slug: "bjorvika", label: "Bjørvika", lat: 59.9078, lng: 10.7570 },
  { slug: "gronland", label: "Grønland", lat: 59.9125, lng: 10.7615 },
  { slug: "st_hanshaugen", label: "St. Hanshaugen", lat: 59.9268, lng: 10.7405 },
  { slug: "torggata", label: "Torggata", lat: 59.9158, lng: 10.7505 },
  { slug: "frogner", label: "Frogner", lat: 59.9175, lng: 10.7060 },
  { slug: "majorstuen", label: "Majorstuen", lat: 59.9292, lng: 10.7155 },
  { slug: "toyen", label: "Tøyen", lat: 59.9155, lng: 10.7755 },
  { slug: "torshov", label: "Torshov", lat: 59.9355, lng: 10.7655 },
  { slug: "kampen", label: "Kampen", lat: 59.9140, lng: 10.7815 },
  { slug: "vulkan", label: "Vulkan", lat: 59.9225, lng: 10.7515 },
  { slug: "hasle", label: "Hasle", lat: 59.9225, lng: 10.7940 },
  { slug: "bislett", label: "Bislett", lat: 59.9242, lng: 10.7335 },
  { slug: "sagene", label: "Sagene", lat: 59.9375, lng: 10.7535 },
  { slug: "aker_brygge", label: "Aker Brygge", lat: 59.9102, lng: 10.7278 },
  { slug: "tjuvholmen", label: "Tjuvholmen", lat: 59.9070, lng: 10.7218 },
  { slug: "sorenga", label: "Sørenga", lat: 59.9032, lng: 10.7525 },
  { slug: "vika", label: "Vika", lat: 59.9128, lng: 10.7285 },
];

export function inferNeighborhoodFromCoords(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number") return "sentrum";
  const toRad = (deg) => (deg * Math.PI) / 180;
  let bestSlug = "sentrum";
  let bestDist = Infinity;
  for (const area of CANONICAL_NEIGHBORHOODS) {
    const dLat = toRad(area.lat - lat);
    const dLng = toRad(area.lng - lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) * Math.cos(toRad(area.lat)) * Math.sin(dLng / 2) ** 2;
    const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (distKm < bestDist) {
      bestDist = distKm;
      bestSlug = area.slug;
    }
  }
  return bestSlug;
}

export function normalizeNeighborhoodSlug(raw) {
  const s = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/-/g, "_");
  if (s === "grønland") return "gronland";
  if (s === "grünerløkka" || s === "grunerløkka") return "grunerlokka";
  if (s === "bjørvika") return "bjorvika";
  if (s === "tøyen") return "toyen";
  if (s === "sørenga") return "sorenga";
  if (s === "st._hanshaugen" || s === "st_hans_haugen") return "st_hanshaugen";
  return s || "sentrum";
}

export function slugify(text) {
  return String(text || "spot")
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function loadEnv() {
  const env = { ...process.env };
  if (fs.existsSync(ENV_PATH)) {
    const raw = fs.readFileSync(ENV_PATH, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!env[key]) env[key] = val;
    }
  }
  if (!env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL missing from environment.");
  }
  if (!env.SUPABASE_SECRET_KEY && !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SECRET_KEY missing from environment.");
  }
  return env;
}

function getServiceKey(env) {
  return env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
}

export async function supabaseFetch(env, pathAndQuery, options = {}) {
  const key = getServiceKey(env);
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${pathAndQuery}`;
  const res = await fetch(url, {
    method: options.method || "GET",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "User-Agent": "smakr-automation/1.0",
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase REST ${res.status} on ${pathAndQuery}: ${text.slice(0, 300)}`);
  }
  if (!text) return null;
  return JSON.parse(text);
}

export async function getAdminEmail(env) {
  const key = getServiceKey(env);
  const admins = await supabaseFetch(env, "profiles?role=eq.admin&select=id&limit=1");
  const adminId = Array.isArray(admins) && admins[0]?.id ? admins[0].id : null;
  if (!adminId) {
    throw new Error("No admin profile found in profiles table.");
  }
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users/${adminId}`;
  const res = await fetch(url, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "User-Agent": "smakr-automation/1.0",
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Admin user lookup failed (${res.status}): ${body.slice(0, 200)}`);
  }
  const user = await res.json();
  if (!user?.email) {
    throw new Error("Admin account has no email address.");
  }
  return String(user.email).trim();
}

export async function serperSearch(env, query, num = 6) {
  const apiKey = env.SERPER_API_KEY?.trim();
  if (!apiKey) throw new Error("SERPER_API_KEY is missing.");
  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, gl: "no", hl: "en", num }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Serper ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return Array.isArray(data.organic) ? data.organic : [];
}

export async function googlePlaceSearch(env, textQuery) {
  const apiKey = env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) throw new Error("GOOGLE_PLACES_API_KEY is missing.");
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri,places.websiteUri,places.photos,places.primaryType,places.priceLevel,places.editorialSummary",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      textQuery,
      languageCode: "en",
      regionCode: "NO",
      locationBias: {
        circle: {
          center: { latitude: 59.9139, longitude: 10.7522 },
          radius: 12000,
        },
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Google Places ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return Array.isArray(data.places) && data.places[0] ? data.places[0] : null;
}

export async function cachePlacePhotoToStorage(env, photoName, slug) {
  const placesKey = env.GOOGLE_PLACES_API_KEY?.trim();
  const serviceKey = getServiceKey(env);
  if (!placesKey || !photoName || !slug) return null;
  try {
    const mediaUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=900&key=${encodeURIComponent(placesKey)}`;
    const mediaRes = await fetch(mediaUrl, { redirect: "follow" });
    if (!mediaRes.ok) return null;
    const arrayBuf = await mediaRes.arrayBuffer();
    const contentType = mediaRes.headers.get("content-type") || "image/jpeg";
    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : "jpg";
    const objectPath = `scout-cache/${slug}.${ext}`;
    const storageBase = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
    const uploadRes = await fetch(`${storageBase}/storage/v1/object/dish-photos/${objectPath}`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "User-Agent": "smakr-automation/1.0",
        "Content-Type": contentType,
        "x-upsert": "true",
      },
      body: Buffer.from(arrayBuf),
    });
    if (!uploadRes.ok) return null;
    return `${storageBase}/storage/v1/object/public/dish-photos/${objectPath}`;
  } catch {
    return null;
  }
}

export async function deleteCachedScoutPhotos(env, photoUrls) {
  const serviceKey = getServiceKey(env);
  const paths = (Array.isArray(photoUrls) ? photoUrls : [])
    .map((u) => {
      const m = String(u || "").match(/\/dish-photos\/(scout-cache\/[^?#]+)/);
      return m ? decodeURIComponent(m[1]) : null;
    })
    .filter(Boolean);
  if (paths.length === 0) return 0;

  try {
    const storageBase = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
    const res = await fetch(`${storageBase}/storage/v1/object/dish-photos`, {
      method: "DELETE",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "User-Agent": "smakr-automation/1.0",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: paths }),
    });
    if (!res.ok) return 0;
    return paths.length;
  } catch {
    return 0;
  }
}

export async function callGeminiJson(env, prompt, options = {}) {
  const apiKey = (env.GEMINI_API_KEY || env.GOOGLE_GENERATIVE_AI_API_KEY || "").trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");
  const temperature = typeof options.temperature === "number" ? options.temperature : 0.4;
  const models = [
    "gemini-3.8-flash",
    "gemini-2.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash-lite",
  ];
  const errors = [];
  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        errors.push(`${model} HTTP ${res.status}: ${JSON.stringify(data).slice(0, 160)}`);
        continue;
      }
      const rawText =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p?.text || "")
          .join("")
          .trim() || "";
      if (!rawText) {
        errors.push(`${model} returned empty text.`);
        continue;
      }
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
      return JSON.parse(cleaned);
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  throw new Error(`All Gemini models failed: ${errors.join(" | ")}`);
}

export async function logAutomationRun(env, entry) {
  const now = new Date().toISOString();
  await supabaseFetch(env, "automation_runs", {
    method: "POST",
    body: {
      job_name: entry.job_name,
      status: entry.status || "ok",
      summary: entry.summary || null,
      items_found: entry.items_found ?? 0,
      items_written: entry.items_written ?? 0,
      details: entry.details || {},
      started_at: entry.started_at || now,
      finished_at: entry.finished_at || now,
    },
  });
}

export async function sendDigestEmail(env, { to, subject, html }) {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error("RESEND_API_KEY is missing.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Smakr Oslo <noreply@smakr.no>",
      to: [to],
      subject,
      html,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.message || `Resend ${res.status}`);
  }
  return body;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildDigestEmailHtml(input) {
  const ACCENT = "#E84A27";
  const INK = "#181615";
  const MUTED = "#6B6459";
  const SOFT = "#8A7F72";
  const PAPER = "#FFFDF8";
  const CANVAS = "#E9DFCC";
  const BORDER = "#E6D9C6";
  const assetBase = "https://www.smakr.no";
  const asset = (name) => `${assetBase}/email/${name}`;
  const mapLight = asset("map-light.jpg");
  const mapDark = asset("map-dark.jpg");
  const avatarLight = asset("mascot-avatar-light.png");
  const avatarDark = asset("mascot-avatar-dark.png");
  const font = `${assetBase}/fonts/Comico-Regular.otf`;
  const hubUrl = input.hubUrl || `${assetBase}/admin/automations`;

  const darkRules = (prefix) => `
    ${prefix}.email-canvas { background-color:#141110 !important; }
    ${prefix}.email-shell { background-color:#141110 !important; background-image:url('${mapDark}') !important; }
    ${prefix}.email-card { background-color:rgba(34,27,23,0.9) !important; border-color:#3A302A !important; }
    ${prefix}.email-quote { background-color:rgba(36,29,24,0.92) !important; border-color:#3A302A !important; }
    ${prefix}.email-chip { background-color:#3A241D !important; border-color:#4A2E24 !important; color:#FF8A68 !important; }
    ${prefix}.email-tag { background-color:#2A211C !important; border-color:#3A302A !important; color:#D8CBB8 !important; }
    ${prefix}.email-ink { color:#F6F0E7 !important; }
    ${prefix}.email-muted { color:#B4A797 !important; }
    ${prefix}.email-soft { color:#8E8274 !important; }
    ${prefix}.email-accent { color:#FF6A45 !important; }
    ${prefix}.email-divider { background-color:#3A302A !important; }
    ${prefix}.email-cta { background-color:#FF6A45 !important; color:#1A1210 !important; }
    ${prefix}.img-light { display:none !important; }
    ${prefix}.img-dark { display:block !important; }
  `;

  const totalAttention =
    input.pendingSpotsCount +
    input.newPitchesCount +
    input.expiredPopupsCount +
    input.pendingClaimsCount;

  const intro =
    totalAttention > 0
      ? "Here is what our Oslo scouts and radar checks lined up for you while you were out. Pick what feels right, skip the rest, and keep the map moving."
      : "Everything in Oslo is quiet right now. Live spots, hours, and queues all look clean.";

  const featured = input.featuredSpot || null;
  const remainingSpotNames = featured
    ? (input.spotNames || []).filter((n) => n !== featured.name)
    : input.spotNames || [];

  const spotSectionHtml = featured
    ? `
          <tr>
            <td class="email-px" style="padding:14px 0 0 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAPER}" class="email-card" style="background-color:rgba(255,253,248,0.94);border-top:1px solid rgba(230,217,198,0.9);border-bottom:1px solid rgba(230,217,198,0.9);border-left:none;border-right:none;">
                <tr>
                  <td class="email-card-pad" style="padding:22px 24px 14px 24px;">
                    <p class="email-accent" style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:11px;letter-spacing:2.4px;font-weight:700;color:${ACCENT};text-transform:uppercase;">Spot Scout Pick</p>
                    <p class="email-h2 email-ink" style="margin:0 0 6px 0;font-family:'Comico','Arial Black',Arial,sans-serif;font-size:26px;line-height:29px;letter-spacing:-.5px;color:${INK};">On the radar this morning.</p>
                  </td>
                </tr>
                ${
                  featured.photoUrl
                    ? `<tr>
                  <td style="padding:0;line-height:0;font-size:0;">
                    <img src="${escapeHtml(featured.photoUrl)}" width="600" alt="${escapeHtml(featured.name)}" style="display:block;width:100%;max-width:600px;max-height:320px;object-fit:cover;height:auto;border:0;">
                  </td>
                </tr>`
                    : ""
                }
                <tr>
                  <td class="email-card-pad" style="padding:18px 24px 22px 24px;">
                    <p class="email-accent" style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:11px;letter-spacing:2.2px;font-weight:700;color:${ACCENT};text-transform:uppercase;">${escapeHtml(featured.category)} / ${escapeHtml(featured.neighborhood)}</p>
                    <p class="email-ink" style="margin:6px 0 0 0;font-family:'Comico','Arial Black',Arial,sans-serif;font-size:25px;line-height:28px;letter-spacing:-.4px;color:${INK};">${escapeHtml(featured.name)}</p>
                    ${
                      featured.rating
                        ? `<p class="email-muted" style="margin:5px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:17px;color:${MUTED};">${featured.rating} &#9733; on Google</p>`
                        : ""
                    }
                    ${
                      featured.summary
                        ? `<p class="email-muted" style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:19px;color:${MUTED};">${escapeHtml(featured.summary)}</p>`
                        : ""
                    }
                    ${
                      remainingSpotNames.length > 0
                        ? `<p class="email-soft" style="margin:14px 0 7px 0;font-family:Arial,Helvetica,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${SOFT};">Also waiting in Spot Scout</p>
                    <p style="margin:0;line-height:28px;">${remainingSpotNames
                      .map(
                        (n) =>
                          `<span bgcolor="#F8F2E8" class="email-tag" style="display:inline-block;margin:0 6px 6px 0;background-color:#F8F2E8;border:1px solid ${BORDER};border-radius:999px;padding:4px 11px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:14px;color:${INK};">${escapeHtml(n)}</span>`
                      )
                      .join("")}</p>`
                        : ""
                    }
                    <div class="email-divider" style="height:1px;background-color:#EFE4D4;line-height:1px;font-size:1px;margin:14px 0 12px 0;">&nbsp;</div>
                    <a class="email-accent" href="${escapeHtml(hubUrl)}" target="_blank" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;font-weight:700;color:${ACCENT};text-decoration:none;">Review spots in Spot Scout &rarr;</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
    : "";

  const pitchList =
    (input.pitchTitles || []).length > 0
      ? input.pitchTitles
          .map(
            (t) =>
              `<li style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:${INK};">${escapeHtml(t)}</li>`
          )
          .join("")
      : `<li style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:${MUTED};">No new ad pitches waiting right now.</li>`;

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Smakr Morning Radar Note</title>
  <style>
    @font-face {
      font-family: 'Comico';
      src: url('${font}') format('opentype');
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
  </style>
  <style>
    @media only screen and (max-width: 600px) {
      .email-shell { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .email-header { padding-left: 16px !important; padding-right: 16px !important; }
      .email-px { padding-left: 0 !important; padding-right: 0 !important; }
      .email-card { border-radius: 0 !important; border-left: none !important; border-right: none !important; }
      .email-quote { border-radius: 0 !important; border-left: none !important; border-right: none !important; }
      .email-card-pad { padding-left: 18px !important; padding-right: 18px !important; }
      .email-headline { font-size: 32px !important; line-height: 35px !important; }
      .email-h2 { font-size: 22px !important; line-height: 25px !important; }
      .email-cta { display: block !important; text-align: center !important; }
      .email-hide-mobile { display: none !important; }
    }
  </style>
  <style>
    @media (prefers-color-scheme: dark) {${darkRules("")}}${darkRules("[data-ogsc] ")}
  </style>
</head>
<body class="email-canvas" style="margin:0;padding:0;background-color:${CANVAS};color:${INK};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${input.pendingSpotsCount} spots to review and ${input.newPitchesCount} ad ideas waiting on Smakr.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CANVAS}" class="email-canvas" style="background-color:${CANVAS};">
    <tr>
      <td align="center" style="padding:0;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${CANVAS}" background="${mapLight}" class="email-shell" style="width:100%;max-width:600px;background-color:${CANVAS};background-repeat:repeat-y;background-position:top center;">
          <tr>
            <td class="email-header" style="padding:18px 24px 14px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="44" valign="middle" style="width:44px;">
                    <img class="img-light" src="${avatarLight}" width="40" height="40" alt="Smakr" style="display:block;width:40px;height:40px;border:0;border-radius:50%;box-shadow:0 2px 6px rgba(24,22,21,0.18);">
                    <img class="img-dark" src="${avatarDark}" width="40" height="40" alt="Smakr" style="display:none;width:40px;height:40px;border:0;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.4);mso-hide:all;">
                  </td>
                  <td style="padding-left:10px;font-family:'Comico','Arial Black',Arial,sans-serif;font-size:20px;line-height:20px;letter-spacing:.5px;" class="email-ink">
                    <span class="email-ink" style="color:${INK};">SMAKR</span><span class="email-accent" style="color:${ACCENT};">.</span>
                  </td>
                  <td align="right" class="email-hide-mobile" style="font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:12px;letter-spacing:2.2px;text-transform:uppercase;">
                    <span class="email-muted" style="color:${MUTED};">Oslo &middot; 59.91 N / 10.75 E</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-px" style="padding:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAPER}" class="email-card" style="background-color:rgba(255,253,248,0.92);border-top:1px solid rgba(230,217,198,0.9);border-bottom:1px solid rgba(230,217,198,0.9);border-left:none;border-right:none;">
                <tr>
                  <td class="email-card-pad" style="padding:28px 24px 26px 24px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 13px 0;">
                      <tr>
                        <td width="9" height="9" bgcolor="${ACCENT}" style="width:9px;height:9px;background-color:${ACCENT};border-radius:50%;"></td>
                        <td class="email-accent" style="padding-left:9px;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:11px;letter-spacing:2.4px;font-weight:700;color:${ACCENT};text-transform:uppercase;">MORNING RADAR NOTE</td>
                      </tr>
                    </table>
                    <h1 class="email-headline email-ink" style="margin:0;font-family:'Comico','Arial Black',Arial,sans-serif;font-size:36px;line-height:38px;letter-spacing:-0.8px;color:${INK};font-weight:400;">Fresh on your desk.</h1>
                    <p class="email-muted" style="margin:14px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:23px;color:${MUTED};">${intro}</p>
                    <p style="margin:16px 0 0 0;line-height:28px;">
                      <span bgcolor="#F8F2E8" class="email-chip" style="display:inline-block;margin:0 6px 6px 0;background-color:#F8F2E8;border:1px solid ${BORDER};border-radius:999px;padding:5px 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;color:${INK};">${input.pendingSpotsCount} spots to check</span>
                      <span bgcolor="#F8F2E8" class="email-chip" style="display:inline-block;margin:0 6px 6px 0;background-color:#F8F2E8;border:1px solid ${BORDER};border-radius:999px;padding:5px 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;color:${INK};">${input.newPitchesCount} ad pitches</span>
                      <span bgcolor="#F8F2E8" class="email-chip" style="display:inline-block;margin:0 6px 6px 0;background-color:#F8F2E8;border:1px solid ${BORDER};border-radius:999px;padding:5px 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;color:${input.expiredPopupsCount > 0 ? ACCENT : INK};">${input.expiredPopupsCount} pop-up alerts</span>
                    </p>
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 0 0;">
                      <tr>
                        <td bgcolor="${ACCENT}" class="email-cta" style="background-color:${ACCENT};border-radius:12px;">
                          <a class="email-cta" href="${escapeHtml(hubUrl)}" target="_blank" style="display:inline-block;padding:15px 28px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:16px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:12px;">Open Automations Hub &rarr;</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ${spotSectionHtml}
          <tr>
            <td class="email-px" style="padding:14px 0 0 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAPER}" class="email-card" style="background-color:rgba(255,253,248,0.92);border-top:1px solid rgba(230,217,198,0.9);border-bottom:1px solid rgba(230,217,198,0.9);border-left:none;border-right:none;">
                <tr>
                  <td class="email-card-pad" style="padding:24px 24px 22px 24px;">
                    <p class="email-accent" style="margin:0 0 7px 0;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:11px;letter-spacing:2.4px;font-weight:700;color:${ACCENT};text-transform:uppercase;">Ad Radar &amp; Upkeep</p>
                    <p class="email-h2 email-ink" style="margin:0 0 14px 0;font-family:'Comico','Arial Black',Arial,sans-serif;font-size:24px;line-height:27px;letter-spacing:-.5px;color:${INK};">Ready for your next post.</p>
                    <ul style="margin:0;padding-left:18px;">${pitchList}</ul>
                    <div class="email-divider" style="height:1px;background-color:#EFE4D4;line-height:1px;font-size:1px;margin:16px 0 13px 0;">&nbsp;</div>
                    <p class="email-muted" style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:18px;color:${MUTED};">Upkeep ledger: ${input.expiredPopupsCount} expired pop-ups &middot; ${input.missingPlaceIdCount} spots without Place ID &middot; ${input.pendingClaimsCount} partner claims waiting.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-px" style="padding:14px 0 24px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAPER}" class="email-quote" style="background-color:rgba(255,253,248,0.7);border-top:1px dashed rgba(232,74,39,0.38);border-bottom:1px dashed rgba(232,74,39,0.38);border-left:none;border-right:none;">
                <tr>
                  <td style="padding:8px 12px 6px 12px;">
                    <img class="img-light" src="${asset("tagline-light.png")}" width="536" alt="for the big backs — foodies" style="display:block;width:100%;max-width:536px;height:auto;border:0;margin:0 auto;">
                    <img class="img-dark" src="${asset("tagline-dark.png")}" width="536" alt="for the big backs — foodies" style="display:none;width:100%;max-width:536px;height:auto;border:0;margin:0 auto;mso-hide:all;">
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td bgcolor="${INK}" style="background-color:${INK};padding:24px 30px 26px 30px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:'Comico','Arial Black',Arial,sans-serif;font-size:22px;letter-spacing:.5px;color:#FFFDF8;">SMAKR<span style="color:${ACCENT};">.</span></td>
                  <td align="right" class="email-hide-mobile" style="font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:14px;letter-spacing:1.8px;color:#A79B8C;text-transform:uppercase;">Oslo &middot; 59.91 N / 10.75 E</td>
                </tr>
              </table>
              <p style="margin:12px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:17px;color:#D8CDC0;">Oslo's live food radar. <a href="https://smakr.no" target="_blank" style="color:${ACCENT};text-decoration:none;font-weight:700;">smakr.no</a></p>
              <div style="height:1px;background-color:#332B26;line-height:1px;font-size:1px;margin:16px 0 14px 0;">&nbsp;</div>
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:15px;color:#A79B8C;">Morning desk note for the Smakr admin team. Need a hand? <a href="mailto:hei@smakr.no" style="color:#F4EFE7;text-decoration:none;">hei@smakr.no</a></p>
            </td>
          </tr>
        </table>
        <p style="margin:14px 0 18px 0;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:14px;color:#9C8F7C;text-align:center;">Smakr Oslo &middot; Built for people who plan dinner before lunch.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

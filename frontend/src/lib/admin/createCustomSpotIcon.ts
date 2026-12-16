import { createClient } from "@supabase/supabase-js";
import { cutoutFoodIconBuffer } from "./cutoutFoodIcon";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export interface CreateCustomSpotIconInput {
  spotName: string;
  dishName?: string;
  referenceImageUrl?: string;
  slug?: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
}

function isSafePublicHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host === "::1"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function generateAndUploadCustomIcon(
  input: CreateCustomSpotIconInput
): Promise<{ iconUrl: string; sizeBytes: number }> {
  const geminiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    ""
  ).trim();
  if (!geminiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    throw new Error("Supabase Storage credentials are not configured.");
  }

  const subject = input.dishName?.trim() || input.spotName.trim();
  const parts: Array<Record<string, unknown>> = [];
  let hasReferencePhoto = false;

  if (input.referenceImageUrl && isSafePublicHttpsUrl(input.referenceImageUrl)) {
    try {
      const imgRes = await fetch(input.referenceImageUrl, { cache: "no-store" });
      if (imgRes.ok) {
        const mimeType = imgRes.headers.get("content-type")?.split(";")[0] || "image/jpeg";
        if (mimeType.startsWith("image/")) {
          const bytes = Buffer.from(await imgRes.arrayBuffer());
          if (bytes.length > 0 && bytes.length <= 6 * 1024 * 1024) {
            parts.push({
              inlineData: {
                mimeType,
                data: bytes.toString("base64"),
              },
            });
            hasReferencePhoto = true;
          }
        }
      }
    } catch {
      // Proceed with text-only prompt if reference download fails
    }
  }

  const promptText = hasReferencePhoto
    ? `Transform this attached real spot photo into a single, centered, original, completely unbranded DSLR studio food photograph of "${subject}" for "${input.spotName}" using Nordic Specialty Realism:
- Faithfulness & Originality: Preserve the dish's authentic real-world micro-textures, colors, proportions, and organic imperfections from the reference photo while creating a clean standalone hero shot. Remove any background scenery, extra plates, tables, hands, napkins, logos, branding, or printed text.
- Vessel Contrast: Keep only the floating dish itself (use a clean, unbranded, non-white matte cup, cone, or stoneware bowl only if the item requires a vessel, with high-contrast outer edges so nothing merges into white).
- Optics & Realism: Natural soft morning daylight, hyper-tactile macro food textures (crispy crust, crumb, cold frost, moisture, froth, or grain), true camera depth. ZERO plastic CGI sheen, ZERO illustration, cartoon, or 3D-render look.
- Framing & Cutout Rule: 20-degree hero angle, centered with generous blank margin on all 4 sides, isolated on a PURE flat solid #FFFFFF white background ONLY, with ABSOLUTELY ZERO drop shadow, contact shadow, floor shadow, reflection, watermark, or text.`
    : `Capture a single, centered, unbranded DSLR studio food photograph of "${subject}" (inspired by "${input.spotName}") using Nordic Specialty Realism:
- Subject & Vessel: ONLY the floating hero dish itself (use a clean, unbranded, non-white matte cup, cone, or stoneware bowl only if the item requires a vessel, with high-contrast outer edges so nothing merges into white).
- Optics & Realism: Natural soft morning daylight, hyper-tactile macro food textures (crispy crust, crumb, cold frost, moisture, froth, or grain), organic real-world imperfections. ZERO plastic CGI sheen, ZERO illustration, cartoon, or 3D-render look.
- Framing & Cutout Rule: 20-degree hero angle, centered with generous blank margin on all 4 sides, isolated on a PURE flat solid #FFFFFF white background ONLY, with ABSOLUTELY ZERO drop shadow, contact shadow, floor shadow, reflection, watermark, or text.`;

  parts.push({ text: promptText });

  const modelsToTry = ["gemini-3.1-flash-lite-image", "gemini-2.5-flash-image"];
  let rawImageBuffer: Buffer | null = null;
  let lastError = "Image generation failed";

  for (const model of modelsToTry) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseModalities: ["IMAGE"],
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastError = `${model} HTTP ${res.status}`;
        continue;
      }
      const outParts = json?.candidates?.[0]?.content?.parts || [];
      for (const p of outParts) {
        const b64 = p?.inlineData?.data;
        if (typeof b64 === "string" && b64.length > 100) {
          rawImageBuffer = Buffer.from(b64, "base64");
          break;
        }
      }
      if (rawImageBuffer) break;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  if (!rawImageBuffer) {
    throw new Error(lastError);
  }

  const webpBuffer = await cutoutFoodIconBuffer(rawImageBuffer, 26, 512);
  const cleanSlug = slugify(input.slug || input.spotName || "custom-spot") || "custom-spot";
  const storagePath = `custom-icons/${cleanSlug}-${Date.now().toString(36)}.webp`;

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error: uploadErr } = await adminClient.storage
    .from("dish-photos")
    .upload(storagePath, webpBuffer, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });

  if (uploadErr) {
    throw new Error(`Storage upload failed: ${uploadErr.message}`);
  }

  const publicUrl = adminClient.storage
    .from("dish-photos")
    .getPublicUrl(storagePath).data.publicUrl;

  return { iconUrl: publicUrl, sizeBytes: webpBuffer.length };
}

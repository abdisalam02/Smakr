import fs from "fs";
import path from "path";
import dns from "dns/promises";
import net from "net";
import { isDeliveryAppImageUrl } from "./imageSource";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const SUBPAGE_PATTERN = /\/(menu|meny|mat|food|galleri|gallery|om-oss|about)(?:[/?#_-]|$)/i;
const SUBPAGE_TEXT_PATTERN = /\b(menu|meny|mat|food|galleri|gallery|om oss|about)\b/i;

const JUNK_URL_PATTERN =
  /logo|icon|favicon|avatar|badge|spinner|arrow|flag|facebook|instagram|tiktok|wolt|foodora|deliveryhero|tripadvisor-badge|pixel|analytics|doubleclick|gravatar|recaptcha|cookie|klarna|vipps/i;
const BAD_EXT_PATTERN = /\.(svg|ico|gif|pdf|mp4|webm|woff2?|ttf|eot|css|js)(?:[?#]|$)/i;
const TINY_THUMB_QUERY_PATTERN =
  /[?&](?:w|width|h|height)=(?:[1-9]|[1-9]\d|1[0-9]\d|2[0-4]\d)(?:&|$)/i;
const TINY_THUMB_DIM_PATTERN =
  /(?:^|[-_/])(?:16|24|32|48|50|64|75|80|96|100|120|150)x(?:16|24|32|48|50|64|75|80|96|100|120|150)(?:\.|[-_/]|$)/i;

const BLOCKED_STOCK_OR_DELIVERY =
  /wolt\.com|foodora\.|deliveryhero\.io|shutterstock\.com|istockphoto\.com|gettyimages\.|alamy\.|dreamstime\.|123rf\.|depositphotos\.|vecteezy\./i;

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

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let normalized = rawUrl.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }
  const parsed = new URL(normalized);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// website URLs are allowed.");
  }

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
    throw new Error("Blocked private or localhost URL.");
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Blocked private IP address.");
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error("Could not resolve website hostname.");
  }
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error("Website resolves to a private network address.");
    }
  }
  return parsed;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
}

function pickBestSrcsetUrl(srcset: string): string | null {
  const candidates = srcset
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split(/\s+/);
      const url = parts[0];
      const descriptor = parts[1] || "";
      let score = 0;
      if (descriptor.endsWith("w")) score = parseInt(descriptor.slice(0, -1), 10) || 0;
      else if (descriptor.endsWith("x")) score = Math.round((parseFloat(descriptor.slice(0, -1)) || 1) * 1000);
      return { url, score };
    })
    .filter((c) => Boolean(c.url));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].url;
}

function isCleanPhotoCandidate(resolvedUrl: string, altText = ""): boolean {
  const lower = resolvedUrl.toLowerCase();
  if (!lower.startsWith("http://") && !lower.startsWith("https://")) return false;
  if (lower.startsWith("data:") || lower.startsWith("blob:")) return false;
  if (isDeliveryAppImageUrl(resolvedUrl)) return false;
  if (BAD_EXT_PATTERN.test(lower)) return false;
  if (JUNK_URL_PATTERN.test(lower)) return false;
  if (TINY_THUMB_QUERY_PATTERN.test(lower)) return false;
  if (TINY_THUMB_DIM_PATTERN.test(lower)) return false;
  if (/\b(logo|favicon|icon|avatar|spinner)\b/i.test(altText)) return false;
  return true;
}

function resolveCandidateUrl(raw: string, baseUrl: string): string | null {
  const cleaned = decodeHtmlEntities(raw).replace(/^['"]|['"]$/g, "").trim();
  if (!cleaned || cleaned.startsWith("data:") || cleaned.startsWith("javascript:")) return null;
  try {
    return new URL(cleaned, baseUrl).toString();
  } catch {
    return null;
  }
}

function extractSubpageLinks(html: string, baseUrl: URL): string[] {
  const found: string[] = [];
  const seen = new Set<string>([baseUrl.href.replace(/\/$/, "")]);
  const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = decodeHtmlEntities(match[1] || "");
    const linkText = match[2].replace(/<[^>]+>/g, " ").trim();
    if (!rawHref || rawHref.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(rawHref)) {
      continue;
    }
    let resolved: URL;
    try {
      resolved = new URL(rawHref, baseUrl);
    } catch {
      continue;
    }
    if (resolved.origin !== baseUrl.origin) continue;
    if (BAD_EXT_PATTERN.test(resolved.pathname)) continue;

    const normalized = resolved.href.replace(/#.*$/, "").replace(/\/$/, "");
    if (seen.has(normalized)) continue;
    if (!SUBPAGE_PATTERN.test(resolved.pathname + resolved.search) && !SUBPAGE_TEXT_PATTERN.test(linkText)) {
      continue;
    }
    seen.add(normalized);
    found.push(resolved.toString());
    if (found.length >= 2) break;
  }
  return found;
}

function extractImagesFromHtml(html: string, pageUrl: string): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const push = (rawUrl: string | null | undefined, altText = "") => {
    if (!rawUrl) return;
    const resolved = resolveCandidateUrl(rawUrl, pageUrl);
    if (!resolved || seen.has(resolved)) return;
    const cleanAlt = decodeHtmlEntities(altText).slice(0, 120);
    if (!isCleanPhotoCandidate(resolved, cleanAlt)) return;
    seen.add(resolved);
    results.push(resolved);
  };

  const imgRegex = /<img\b[^>]*>/gi;
  let imgMatch: RegExpExecArray | null;
  while ((imgMatch = imgRegex.exec(html)) !== null) {
    const tag = imgMatch[0];
    const widthAttr = tag.match(/\bwidth=["']?(\d+)["']?/i);
    const heightAttr = tag.match(/\bheight=["']?(\d+)["']?/i);
    if (
      (widthAttr && Number(widthAttr[1]) > 0 && Number(widthAttr[1]) < 180) ||
      (heightAttr && Number(heightAttr[1]) > 0 && Number(heightAttr[1]) < 140)
    ) {
      continue;
    }
    const altMatch = tag.match(/\balt=["']([^"']*)["']/i);
    const srcsetMatch = tag.match(/\b(?:data-srcset|srcset)=["']([^"']+)["']/i);
    const dataSrcMatch = tag.match(/\b(?:data-src|data-lazy-src|data-original)=["']([^"']+)["']/i);
    const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
    push((srcsetMatch?.[1] ? pickBestSrcsetUrl(srcsetMatch[1]) : null) || dataSrcMatch?.[1] || srcMatch?.[1], altMatch?.[1] || "");
  }

  const sourceRegex = /<source\b[^>]*srcset=["']([^"']+)["'][^>]*>/gi;
  let sourceMatch: RegExpExecArray | null;
  while ((sourceMatch = sourceRegex.exec(html)) !== null) {
    push(pickBestSrcsetUrl(sourceMatch[1]), "");
  }

  const metaRegex = /<meta\b[^>]*>/gi;
  let metaMatch: RegExpExecArray | null;
  while ((metaMatch = metaRegex.exec(html)) !== null) {
    const tag = metaMatch[0];
    if (!/(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image)["']/i.test(tag)) continue;
    const contentMatch = tag.match(/content=["']([^"']+)["']/i);
    if (contentMatch?.[1]) push(contentMatch[1], "Featured site photo");
  }

  return results;
}

async function fetchPageHtml(url: string): Promise<{ html: string; finalUrl: string } | null> {
  try {
    let currentUrl = await assertSafePublicUrl(url);
    let res: Response | null = null;
    for (let hop = 0; hop <= 3; hop++) {
      res = await fetch(currentUrl.toString(), {
        redirect: "manual",
        signal: AbortSignal.timeout(7000),
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9,nb;q=0.8",
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location || hop === 3) return null;
        currentUrl = await assertSafePublicUrl(new URL(location, currentUrl).toString());
        continue;
      }
      break;
    }
    if (!res || !res.ok) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("text/html") && !ct.includes("application/xhtml")) return null;
    const finalUrl = res.url || currentUrl.toString();
    await assertSafePublicUrl(finalUrl);
    return { html: await res.text(), finalUrl };
  } catch {
    return null;
  }
}

/**
 * Tier 2 fallback: pulls candidate food photos directly from the restaurant's own official site.
 */
export async function scrapeOfficialWebsitePhotos(rawUrl: string, limit = 8): Promise<string[]> {
  if (!rawUrl?.trim()) return [];
  try {
    const safeUrl = await assertSafePublicUrl(rawUrl);
    const home = await fetchPageHtml(safeUrl.toString());
    if (!home) return [];

    const homeBase = new URL(home.finalUrl);
    const subpageUrls = extractSubpageLinks(home.html, homeBase);
    const subpages = await Promise.allSettled(subpageUrls.map((u) => fetchPageHtml(u)));

    const pages = [home];
    for (const s of subpages) {
      if (s.status === "fulfilled" && s.value) pages.push(s.value);
    }

    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const page of pages) {
      for (const u of extractImagesFromHtml(page.html, page.finalUrl)) {
        if (seen.has(u)) continue;
        seen.add(u);
        deduped.push(u);
        if (deduped.length >= limit) return deduped;
      }
    }
    return deduped;
  } catch {
    return [];
  }
}

function resolveSerperKey(): string {
  const fromEnv = process.env.SERPER_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  try {
    for (const candidate of [
      path.join(process.cwd(), ".env.local"),
      path.join(process.cwd(), "frontend", ".env.local"),
    ]) {
      if (!fs.existsSync(candidate)) continue;
      const content = fs.readFileSync(candidate, "utf8");
      const m = content.match(/^SERPER_API_KEY=(.+)$/m);
      if (m?.[1]) return m[1].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    // ignore read errors
  }
  return "";
}

/**
 * Tier 3 last-resort fallback: Serper image search strictly excluding Wolt/Foodora & stock photo sites.
 */
export async function searchCleanWebDishImages(
  spotName: string,
  dishName: string,
  limit = 4
): Promise<string[]> {
  const serperKey = resolveSerperKey();
  if (!serperKey || !dishName.trim()) return [];

  try {
    const query = `${spotName} ${dishName} Oslo food`
      .replace(/["""'']/g, "")
      .replace(/\s+/g, " ")
      .trim();

    const res = await fetch("https://google.serper.dev/images", {
      method: "POST",
      headers: {
        "X-API-KEY": serperKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: query,
        gl: "no",
        hl: "en",
        num: 12,
      }),
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      images?: Array<{ imageUrl?: string; link?: string; imageWidth?: number }>;
    };

    const clean: string[] = [];
    const seen = new Set<string>();
    for (const item of data.images || []) {
      const imgUrl = (item.imageUrl || "").trim();
      const pageUrl = (item.link || "").trim();
      if (!imgUrl || !/^https?:\/\//i.test(imgUrl) || seen.has(imgUrl)) continue;
      if (isDeliveryAppImageUrl(imgUrl) || isDeliveryAppImageUrl(pageUrl)) continue;
      if (BLOCKED_STOCK_OR_DELIVERY.test(imgUrl) || BLOCKED_STOCK_OR_DELIVERY.test(pageUrl)) {
        continue;
      }
      if (typeof item.imageWidth === "number" && item.imageWidth > 0 && item.imageWidth < 350) {
        continue;
      }
      seen.add(imgUrl);
      clean.push(imgUrl);
      if (clean.length >= limit) break;
    }
    return clean;
  } catch {
    return [];
  }
}

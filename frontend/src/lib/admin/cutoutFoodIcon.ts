import sharp from "sharp";

/**
 * High-fidelity food icon alpha cutout pipeline (mirrors scripts/cutout-food-icon.mjs).
 * Flood-fills corner-sampled background, dissolves neutral studio shadows, clears enclosed
 * holes, drops tiny specks, feathers 1px boundary, and outputs a 512x512 transparent WebP.
 */
export async function cutoutFoodIconBuffer(
  rawBuffer: Buffer,
  tol = 26,
  size = 512
): Promise<Buffer> {
  const { data, info } = await sharp(rawBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const patch = Math.min(12, Math.floor(w / 4), Math.floor(h / 4));

  let br = 0;
  let bg = 0;
  let bb = 0;
  let n = 0;
  for (const [cx, cy] of [
    [0, 0],
    [w - patch, 0],
    [0, h - patch],
    [w - patch, h - patch],
  ]) {
    for (let y = cy; y < cy + patch; y++) {
      for (let x = cx; x < cx + patch; x++) {
        const i = (y * w + x) * 4;
        br += data[i];
        bg += data[i + 1];
        bb += data[i + 2];
        n++;
      }
    }
  }
  if (n > 0) {
    br /= n;
    bg /= n;
    bb /= n;
  }

  const dist = (i: number) =>
    Math.max(
      Math.abs(data[i] - br),
      Math.abs(data[i + 1] - bg),
      Math.abs(data[i + 2] - bb)
    );

  const bgMask = new Uint8Array(w * h);
  const stack: number[] = [];
  const tryPush = (x: number, y: number) => {
    const p = y * w + x;
    if (!bgMask[p] && dist(p * 4) <= tol) {
      bgMask[p] = 1;
      stack.push(p);
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }
  while (stack.length > 0) {
    const p = stack.pop()!;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) tryPush(x - 1, y);
    if (x < w - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < h - 1) tryPush(x, y + 1);
  }

  // Neutral shadow flood-fill adjacent to border background
  const isShadow = (i: number) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    return Math.min(r, g, b) > 172 && Math.max(r, g, b) - Math.min(r, g, b) <= 17;
  };
  for (let p = 0; p < w * h; p++) {
    if (!bgMask[p]) continue;
    const x = p % w;
    const y = (p - x) / w;
    for (const q of [
      x > 0 ? p - 1 : -1,
      x < w - 1 ? p + 1 : -1,
      y > 0 ? p - w : -1,
      y < h - 1 ? p + w : -1,
    ]) {
      if (q >= 0 && !bgMask[q] && isShadow(q * 4)) {
        bgMask[q] = 1;
        stack.push(q);
      }
    }
  }
  while (stack.length > 0) {
    const p = stack.pop()!;
    const x = p % w;
    const y = (p - x) / w;
    for (const q of [
      x > 0 ? p - 1 : -1,
      x < w - 1 ? p + 1 : -1,
      y > 0 ? p - w : -1,
      y < h - 1 ? p + w : -1,
    ]) {
      if (q >= 0 && !bgMask[q] && isShadow(q * 4)) {
        bgMask[q] = 1;
        stack.push(q);
      }
    }
  }

  // Enclosed background holes (handle loops, gaps)
  const seen = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (bgMask[s] || seen[s] || dist(s * 4) > tol) continue;
    const comp = [s];
    seen[s] = 1;
    for (let k = 0; k < comp.length; k++) {
      const p = comp[k];
      const x = p % w;
      const y = (p - x) / w;
      for (const q of [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        y > 0 ? p - w : -1,
        y < h - 1 ? p + w : -1,
      ]) {
        if (q >= 0 && !bgMask[q] && !seen[q] && dist(q * 4) <= tol) {
          seen[q] = 1;
          comp.push(q);
        }
      }
    }
    if (comp.length > w * h * 0.004) {
      for (const p of comp) bgMask[p] = 1;
    }
  }

  // Drop tiny detached specks (< 4% of main subject)
  const label = new Int32Array(w * h);
  const sizes = [0];
  for (let s = 0; s < w * h; s++) {
    if (bgMask[s] || label[s]) continue;
    const id = sizes.length;
    let count = 0;
    const st = [s];
    label[s] = id;
    while (st.length > 0) {
      const p = st.pop()!;
      count++;
      const x = p % w;
      const y = (p - x) / w;
      for (const q of [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        y > 0 ? p - w : -1,
        y < h - 1 ? p + w : -1,
      ]) {
        if (q >= 0 && !bgMask[q] && !label[q]) {
          label[q] = id;
          st.push(q);
        }
      }
    }
    sizes.push(count);
  }
  const biggest = Math.max(...sizes);
  for (let p = 0; p < w * h; p++) {
    if (!bgMask[p] && sizes[label[p]] < biggest * 0.04) bgMask[p] = 1;
  }

  // Soft 1px alpha feather on boundaries
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      if (bgMask[p]) {
        data[i + 3] = 0;
        continue;
      }
      const touches =
        (x > 0 && bgMask[p - 1]) ||
        (x < w - 1 && bgMask[p + 1]) ||
        (y > 0 && bgMask[p - w]) ||
        (y < h - 1 && bgMask[p + w]);
      if (touches) {
        const d = dist(i);
        data[i + 3] = Math.max(
          0,
          Math.min(255, Math.round(((d - tol * 0.4) / (tol * 2.2)) * 255))
        );
      }
    }
  }

  const cut = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer();
  const trimmed = await sharp(cut).trim({ threshold: 8 }).toBuffer();
  const inner = Math.round(size * 0.92);
  const fitted = await sharp(trimmed)
    .resize(inner, inner, {
      fit: "inside",
      kernel: "lanczos3",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();

  const meta = await sharp(fitted).metadata();
  const fw = meta.width || inner;
  const fh = meta.height || inner;

  return sharp(fitted)
    .extend({
      top: Math.floor((size - fh) / 2),
      bottom: Math.ceil((size - fh) / 2),
      left: Math.floor((size - fw) / 2),
      right: Math.ceil((size - fw) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 92, alphaQuality: 100, effort: 6 })
    .toBuffer();
}

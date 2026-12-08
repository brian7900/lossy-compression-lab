// The two lossy compressors. No page code here, so they can be tested on their own.

// ---- Warm-up squeezer ----
// Keep the first letter of every word, and drop the vowels (a, e, i, o, u) from the rest.
// Spaces and punctuation stay. Every character counts as 1 byte.
export function squeeze(text) {
  return String(text).replace(/[A-Za-z]+/g, word => word[0] + word.slice(1).replace(/[aeiou]/gi, ''));
}
export const byteLength = s => [...String(s)].length;

// ---- Image lab ----
// Block sizes on the slider. 1 means every pixel is kept (no compression).
export const BLOCK_SIZES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 32, 40];
export const BYTES_PER_COLOR = 3; // red, green and blue: 1 byte each

// Size in bytes of a width x height image stored with one color per block.
export function imageBytes(width, height, block = 1) {
  return Math.ceil(width / block) * Math.ceil(height / block) * BYTES_PER_COLOR;
}

// Replace each block x block square with the average color of its pixels.
// `rgba` is the pixel data from a canvas (4 numbers per pixel). Returns new pixel data.
export function pixelate(rgba, width, height, block) {
  const out = new Uint8ClampedArray(rgba.length);
  for (let by = 0; by < height; by += block) {
    for (let bx = 0; bx < width; bx += block) {
      const x1 = Math.min(bx + block, width), y1 = Math.min(by + block, height);
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = by; y < y1; y++) {
        for (let x = bx; x < x1; x++) {
          const i = (y * width + x) * 4;
          r += rgba[i]; g += rgba[i + 1]; b += rgba[i + 2]; n++;
        }
      }
      r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
      for (let y = by; y < y1; y++) {
        for (let x = bx; x < x1; x++) {
          const i = (y * width + x) * 4;
          out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255;
        }
      }
    }
  }
  return out;
}

export const percentSmaller = (original, compressed) => (original ? (1 - compressed / original) * 100 : 0);
export function formatPct(p) {
  const r = Math.round(p * 10) / 10;
  return `${Object.is(r, -0) ? 0 : r}%`;
}
export const commas = n => Number(n).toLocaleString('en-US');

// Turn what a student pasted into the address of a picture.
// Search-result links from Google Images (imgurl=) and Bing (mediaurl=) are unwrapped to the picture itself.
// (Browsers load http:// pictures over https:// on their own when the page is https.)
export function imageAddress(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return { error: 'Paste an image address first.' };
  if (/^data:image\//i.test(s)) return { url: s, host: '' };
  let u;
  try { u = new URL(s); } catch { return { error: 'That doesn\'t look like a web address. It should start with https://' }; }
  if (!/^https?:$/.test(u.protocol)) return { error: 'The address should start with https://' };
  for (const key of ['imgurl', 'mediaurl']) {
    const inner = u.searchParams.get(key);
    if (!inner) continue;
    try {
      const v = new URL(inner);
      if (/^https?:$/.test(v.protocol)) { u = v; break; }
    } catch { /* not a link, keep the original */ }
  }
  return { url: u.href, host: u.hostname.replace(/^www\./, '') };
}

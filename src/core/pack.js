/** Spielstand für Fehlerberichte packen und wieder auspacken (ohne DOM, auch in Node testbar). */

/** Präfix des gepackten Spielstands im Bericht (Version 1: deflate-raw + Base64). */
export const SAVE_TAG = 'lumera-save:1:';
const b64 = (u8) => {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000)
    s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};

async function pipe(bytes, stream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Spielstand packen (ohne Kompression als reines JSON in Base64). */
export async function packSave(S) {
  const raw = new TextEncoder().encode(JSON.stringify(S));
  if (typeof CompressionStream === 'undefined') return 'lumera-json:' + b64(raw);
  return SAVE_TAG + b64(await pipe(raw, new CompressionStream('deflate-raw')));
}

/** Gepackten Spielstand aus einem Bericht wieder lesen (oder null). */
export async function unpackSave(text) {
  const m = /lumera-(save:1|json):([A-Za-z0-9+/=]+)/.exec(text || '');
  if (!m) return null;
  try {
    let bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    if (m[1] !== 'json') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

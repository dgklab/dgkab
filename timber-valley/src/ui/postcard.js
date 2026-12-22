// A postcard: one picture on cream paper with the name of the valley.
import { captionOf } from '../core/album.js';

export const CARD = { w: 1200, h: 900, edge: 44, foot: 150 };

// The part of a picture that fills a frame of another shape, from its middle.
export function cover(w, h, fw, fh) {
  const k = Math.min(w / fw, h / fh), sw = fw * k, sh = fh * k;
  return [(w - sw) / 2, (h - sh) / 2, sw, sh];
}

const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function drawPostcard(picture) {
  const img = await load(picture.src), { w, h, edge, foot } = CARD, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'), fw = w - edge * 2, fh = h - edge - foot;
  g.fillStyle = '#faf6ed'; g.fillRect(0, 0, w, h);
  g.drawImage(img, ...cover(img.naturalWidth, img.naturalHeight, fw, fh), edge, edge, fw, fh);
  g.textBaseline = 'alphabetic'; g.fillStyle = '#2e2922';
  let size = 54; const serif = '"Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif';
  do g.font = `${size}px ${serif}`; while (g.measureText(picture.name).width > fw * 0.62 && (size -= 2) > 22);
  g.fillText(picture.name, edge + 4, h - 80);
  g.fillStyle = '#6b6254'; g.font = `30px ${serif}`;
  g.fillText(captionOf(picture), edge + 4, h - 34);
  g.textAlign = 'right'; g.fillText('Come and see', w - edge - 4, h - 34);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('no picture'))), 'image/jpeg', 0.88));
}

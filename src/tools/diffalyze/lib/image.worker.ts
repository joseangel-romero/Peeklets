import pixelmatch from 'pixelmatch';

export interface ImageRequest { a: ImageData; b: ImageData; tolerance: number }
export interface ImageResult { image: ImageData; percent: number; identical: boolean }

const MARK = [226, 0, 116] as const;

self.onmessage = (e: MessageEvent<ImageRequest>) => {
  const { a, b, tolerance } = e.data;
  // Both inputs are already cropped to their own size; compare where they overlap.
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  const crop = (img: ImageData) => {
    if (img.width === w && img.height === h) return img.data;
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) out.set(img.data.subarray(y * img.width * 4, (y * img.width + w) * 4), y * w * 4);
    return out;
  };
  const pa = crop(a);
  const pb = crop(b);
  const overlap = new Uint8ClampedArray(w * h * 4);
  const changed = pixelmatch(pa, pb, overlap, w, h, { threshold: tolerance, includeAA: true, alpha: 0.25, diffColor: [...MARK] });

  // Any area only one image covers is a difference too.
  const image = new ImageData(Math.max(a.width, b.width), Math.max(a.height, b.height));
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const inside = (img: ImageData) => x < img.width && y < img.height;
      if ((x < w && y < h) || !(inside(a) || inside(b))) continue;
      image.data.set([...MARK, 255], (y * image.width + x) * 4);
    }
  }
  for (let y = 0; y < h; y++) image.data.set(overlap.subarray(y * w * 4, (y + 1) * w * 4), y * image.width * 4);

  const union = a.width * a.height + b.width * b.height - w * h;
  const sameSize = a.width === b.width && a.height === b.height;
  const result: ImageResult = {
    image,
    percent: ((changed + union - w * h) / union) * 100,
    identical: sameSize && a.data.every((v, i) => v === b.data[i]),
  };
  self.postMessage(result, { transfer: [image.data.buffer] });
};

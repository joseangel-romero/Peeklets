/** Some browsers protect against tracking by returning false pixels, which would ruin an image. */
export function pixelsAreFalse(): boolean {
  const ctx = new OffscreenCanvas(8, 8).getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = 'rgb(10, 200, 90)';
  ctx.fillRect(0, 0, 8, 8);
  return ctx.getImageData(0, 0, 8, 8).data.some((v, i) => Math.abs(v - [10, 200, 90, 255][i % 4]) > 8);
}

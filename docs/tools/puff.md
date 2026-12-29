# Puff

Shrinks, converts and cleans images before they are sent or published.

**Relative size:** small

## First version

Several images at once; JPEG, PNG, WebP and AVIF; resizing; removal of location and other metadata; file size before and after.

## Can share with Diffalyze

The image slider suits a before and after quality check. File loading and background jobs also apply.

## Libraries

`@jsquash/webp`, `@jsquash/avif` and `@jsquash/jpeg` (Apache-2.0).

## Watch out for

Encoding AVIF is slow on phones. Opening HEIC files from an iPhone requires libheif (LGPL): leave it for the second version. Apply the photo orientation before removing it.

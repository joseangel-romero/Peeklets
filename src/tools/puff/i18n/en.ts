const en = {
  page: {
    title: 'Compress and convert images: JPEG, PNG, WebP and AVIF | Puff',
    description: 'Make images lighter, change their format or size, and remove their location and other metadata. Free, no account, and nothing leaves your browser.',
    h1: 'Make images lighter',
    lead: 'Shrink, convert and clean your images. Nothing is uploaded.',
  },
  app: {
    drop: 'Drop or paste your images', dropHere: 'Drop them here', choose: 'Choose images', add: 'Add images', example: 'Try an example', startOver: 'Start over',
    format: 'Format', keep: 'Original', quality: 'Quality', maxSize: 'Maximum size', maxWidth: 'Maximum width in pixels', maxHeight: 'Maximum height in pixels', any: 'Any',
    pngHint: 'PNG keeps every pixel, so it has no quality setting. WebP and AVIF are usually much smaller.',
    images: 'Images', show: 'Compare {name}', download: 'Download {name}', remove: 'Remove {name}',
    before: 'Before', after: 'After', position: 'Divider position', zoom: 'Zoom', zoomFit: 'Fit', zoomFull: 'Actual size',
    waiting: 'Waiting', working: 'Working…', progress: 'Working: {n} of {total} ready', total: '{before} → {after}',
    location: 'Location removed', kept: 'It was already well compressed: the metadata is gone and the pixels are untouched.',
    downloadOne: 'Download', downloadAll: 'Download all', zipFailed: 'The ZIP file could not be created. Download the images one by one.',
    exampleFailed: 'The example could not be loaded. Check your connection and try again.',
    rejected: {
      unsupported: '{name} is not a JPEG, PNG, WebP or AVIF image.',
      heic: '{name} is a HEIC photo, which Puff cannot open yet. On an iPhone, you can export it as JPEG.',
      animated: '{name} is animated, and converting it would leave a single frame.',
      tooLarge: '{name} is too large to open in the browser (limit: 64 megapixels).',
      damaged: '{name} could not be opened. It may be damaged.',
    },
    problems: {
      damaged: 'This image could not be opened. It may be damaged.',
      blocked: 'Your browser’s tracking protection alters images. Allow this site to use canvas data and try again.',
      offline: 'The converter for this format could not be downloaded. Connect to the internet and try again.',
      timeout: 'This took too long and was stopped. Try a smaller size or another format.',
      failed: 'This image could not be converted. It may need more memory than the browser allows; try a smaller size.',
    },
    retry: 'Try again',
  },
  faqTitle: 'Questions',
  faq: [
    ['Are my images uploaded?', 'No. They are converted inside your browser and are never sent or saved anywhere. Once you have opened the page, it keeps working without a connection. AVIF needs a larger download, stored the first time you use it.'],
    ['What exactly is removed?', 'The location, date, camera, author, comments, thumbnails and anything else stored next to the picture. Rotated photos stay the right way up. The picture itself does not change, so anything visible in it is still there.'],
    ['Which format should I choose?', 'JPEG opens everywhere. WebP is smaller and works in every current browser. AVIF is usually the smallest, but it is slower to create and some programs cannot open it. PNG suits drawings and screenshots that must stay exact.'],
    ['Why did an image not get smaller?', 'It was already well compressed. If you keep the format and size, Puff never returns a heavier JPEG, PNG or WebP: it only removes the metadata. Lower the quality or the size, or try another format.'],
    ['Can I open HEIC photos?', 'Not yet. On an iPhone, choose Settings > Camera > Formats > Most Compatible to take photos as JPEG.'],
  ],
};
export default en;
export type Dict = typeof en;

import 'pdfjs-dist/build/pdf.worker.mjs';

// PDF.js ignores messages that are not its own.
addEventListener('message', ({ data }) => {
  if (Array.isArray(data?.turns)) (globalThis as { peekletsTurns?: number[] }).peekletsTurns = data.turns;
});

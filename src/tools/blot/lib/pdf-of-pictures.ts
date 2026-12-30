export interface Picture { jpeg: Uint8Array; /** In pixels. */ width: number; height: number; /** Size of the page, in points. */ w: number; h: number }

/** Writes a PDF where each page is a single picture. There is no text, no metadata and nothing under the covers. */
export function pdfOfPictures(pictures: Picture[]): Blob {
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;
  const put = (piece: string | Uint8Array) => { const bytes = typeof piece === 'string' ? encoder.encode(piece) : new Uint8Array(piece); parts.push(bytes); length += bytes.length; };
  const object = (id: number, ...pieces: (string | Uint8Array)[]) => { offsets[id] = length; put(`${id} 0 obj\n`); pieces.forEach(put); put('\nendobj\n'); };
  const n = (value: number) => String(Math.round(value * 1000) / 1000);

  put('%PDF-1.4\n');
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pictures.length} /Kids [${pictures.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  pictures.forEach(({ jpeg, width, height, w, h }, i) => {
    const page = 3 + i * 3;
    const draw = `q ${n(w)} 0 0 ${n(h)} 0 0 cm /P Do Q`;
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(w)} ${n(h)}] /Resources << /XObject << /P ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`);
    object(page + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    object(page + 2, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
  });
  const start = length;
  put(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`);
  put(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

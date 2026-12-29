import type { Dict } from './en';

const es: Dict = {
  page: {
    title: 'Comprimir y convertir imágenes: JPEG, PNG, WebP y AVIF | Puff',
    description: 'Reduce el peso de tus imágenes, cambia su formato o tamaño y quita la ubicación y otros metadatos. Gratis, sin cuenta y sin salir de tu navegador.',
    h1: 'Aligera tus imágenes',
    lead: 'Reduce, convierte y limpia tus imágenes. No se sube nada.',
  },
  app: {
    drop: 'Suelta o pega tus imágenes', dropHere: 'Suéltalas aquí', choose: 'Elegir imágenes', add: 'Añadir imágenes', example: 'Probar un ejemplo', startOver: 'Empezar de nuevo',
    format: 'Formato', keep: 'Original', quality: 'Calidad', maxSize: 'Tamaño máximo', maxWidth: 'Anchura máxima en píxeles', maxHeight: 'Altura máxima en píxeles', any: 'Libre',
    pngHint: 'PNG conserva cada píxel, así que no tiene ajuste de calidad. WebP y AVIF suelen pesar mucho menos.',
    images: 'Imágenes', show: 'Comparar {name}', download: 'Descargar {name}', remove: 'Quitar {name}',
    before: 'Antes', after: 'Después', position: 'Posición del divisor', zoom: 'Zoom', zoomFit: 'Ajustar', zoomFull: 'Tamaño real',
    waiting: 'En espera', working: 'Trabajando…', progress: 'Trabajando: {n} de {total} listas', total: '{before} → {after}',
    location: 'Ubicación eliminada', kept: 'Ya estaba bien comprimida: se han quitado los metadatos sin tocar los píxeles.',
    downloadOne: 'Descargar', downloadAll: 'Descargar todas', zipFailed: 'No se ha podido crear el archivo ZIP. Descarga las imágenes una a una.',
    exampleFailed: 'No se ha podido cargar el ejemplo. Comprueba tu conexión e inténtalo de nuevo.',
    rejected: {
      unsupported: '{name} no es una imagen JPEG, PNG, WebP o AVIF.',
      heic: '{name} es una foto HEIC, que Puff todavía no puede abrir. En un iPhone puedes exportarla como JPEG.',
      animated: '{name} es una animación, y al convertirla solo quedaría un fotograma.',
      tooLarge: '{name} es demasiado grande para abrirla en el navegador (límite: 64 megapíxeles).',
      damaged: 'No se ha podido abrir {name}. Puede estar dañada.',
    },
    problems: {
      damaged: 'No se ha podido abrir esta imagen. Puede estar dañada.',
      blocked: 'La protección contra el rastreo de tu navegador altera las imágenes. Permite que esta web use los datos de canvas e inténtalo de nuevo.',
      offline: 'No se ha podido descargar el conversor de este formato. Conéctate a internet e inténtalo de nuevo.',
      timeout: 'Ha tardado demasiado y se ha detenido. Prueba con un tamaño menor u otro formato.',
      failed: 'No se ha podido convertir esta imagen. Puede necesitar más memoria de la que permite el navegador; prueba con un tamaño menor.',
    },
    retry: 'Reintentar',
  },
  faqTitle: 'Preguntas',
  faq: [
    ['¿Se suben mis imágenes?', 'No. Se convierten dentro de tu navegador y no se envían ni se guardan en ningún sitio. Una vez abierta la página, sigue funcionando sin conexión. AVIF necesita una descarga mayor, que se guarda la primera vez que lo usas.'],
    ['¿Qué se elimina exactamente?', 'La ubicación, la fecha, la cámara, el autor, los comentarios, las miniaturas y cualquier otro dato guardado junto a la imagen. Las fotos giradas se siguen viendo del derecho. La imagen en sí no cambia: lo que se ve en ella sigue ahí.'],
    ['¿Qué formato elijo?', 'JPEG se abre en todas partes. WebP pesa menos y funciona en todos los navegadores actuales. AVIF suele ser el más ligero, pero tarda más en crearse y algunos programas no lo abren. PNG va bien para dibujos y capturas que deben quedar exactos.'],
    ['¿Por qué una imagen no pesa menos?', 'Ya estaba bien comprimida. Si mantienes el formato y el tamaño, Puff nunca devuelve un JPEG, PNG o WebP más pesado: solo quita los metadatos. Baja la calidad o el tamaño, o prueba otro formato.'],
    ['¿Puedo abrir fotos HEIC?', 'Todavía no. En un iPhone, elige Ajustes > Cámara > Formatos > Más compatible para hacer las fotos en JPEG.'],
  ],
};
export default es;

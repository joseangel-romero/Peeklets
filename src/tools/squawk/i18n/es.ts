import type { Dict } from './en';

const es: Dict = {
  page: {
    title: 'Pasar audio a texto y subtítulos, gratis y en privado | Squawk',
    description: 'Transcribe una grabación en tu navegador, corrige el texto y guárdalo como documento o subtítulos. El audio no se sube a ningún sitio.',
    h1: 'Pasa audio a texto',
    lead: 'Transcribe una grabación y corrígela. El audio no sale de tu dispositivo.',
  },
  app: {
    drop: 'Suelta aquí una grabación', dropHere: 'Suéltala aquí', choose: 'Elegir audio', example: 'Probar un ejemplo', opening: 'Abriendo {name}…',
    language: 'Idioma', detect: 'Detectarlo', start: 'Transcribir', again: 'Transcribir de nuevo', stop: 'Parar', close: 'Cerrar', undo: 'Deshacer', redo: 'Rehacer', play: 'Reproducir', pause: 'Pausar', position: 'Posición',
    first: 'La primera vez se descarga un modelo de voz de unos {size} MB, que se guarda en este navegador. Mejor con wifi.', stored: 'El modelo de voz ya está en este navegador.', forget: 'Borrar el modelo', forgotten: 'Se ha borrado el modelo. Se volverá a descargar cuando lo necesites.',
    mistakes: 'Comete errores, sobre todo con nombres, ruido y varias voces a la vez. Revisa el texto antes de usarlo.',
    downloading: 'Descargando el modelo de voz… {n} %', starting: 'Preparando…', working: 'Transcribiendo… {n} %', left: ['queda 1 minuto aproximadamente', 'quedan unos {n} minutos'], seconds: 'queda menos de un minuto', heard: 'Idioma: {name}',
    export: 'Exportar', copy: 'Copiar texto', copied: 'Copiado', copyFailed: 'El navegador no ha permitido copiar. Expórtalo como texto.', text: 'Texto (.txt)', timed: 'Texto con tiempos (.txt)', srt: 'Subtítulos (.srt)', vtt: 'Subtítulos para la web (.vtt)',
    lines: ['1 línea', '{n} líneas'], nothing: 'No se ha encontrado voz en esta grabación. Si la hay, elige su idioma e inténtalo de nuevo.', partial: 'Detenido. Esto es lo que se ha transcrito.', replace: 'Se perderán tus correcciones. Repítelo para continuar.',
    exampleFailed: 'No se ha podido cargar el ejemplo. Comprueba tu conexión e inténtalo de nuevo.',
    problems: {
      large: '{name} es demasiado grande. El límite es de 300 MB.', long: '{name} es demasiado larga. El límite es de una hora.', unreadable: 'No se ha podido abrir {name}. Puede que este navegador no conozca su formato. MP3 y WAV funcionan en todos.', silent: '{name} no tiene sonido.',
      download: 'No se ha podido descargar el modelo de voz. Conéctate a internet e inténtalo de nuevo.', memory: 'Este dispositivo no tiene suficiente memoria libre. Cierra otras pestañas e inténtalo de nuevo.', failed: 'No se ha podido transcribir la grabación. Inténtalo de nuevo o con una más corta.',
    },
  },
  lines: { label: 'Transcripción', line: 'Texto en {time}', play: 'Reproducir desde {time}', keys: 'Intro divide una línea. Retroceso al principio la une a la anterior.' },
  faqTitle: 'Preguntas',
  faq: [
    ['¿Se sube mi grabación?', 'No. El modelo de voz funciona dentro de tu navegador. Lo que se descarga es el modelo; tu audio no se envía ni se guarda.'],
    ['¿Cuánto tarda?', 'En un ordenador reciente, mucho menos de lo que dura la grabación. Un móvil modesto puede necesitar tanto como dura, o más. Deja esta página abierta y a la vista hasta que termine.'],
    ['¿Es preciso?', 'Con una voz clara comete pocos errores. Es peor con ruido, música, acentos marcados, nombres poco comunes o varias personas a la vez, y no dice quién habla. En los silencios largos puede escribir algo que nadie ha dicho, así que revisa el texto.'],
    ['¿Por qué hay una descarga tan grande?', 'Es el modelo que reconoce la voz: Whisper, creado por OpenAI y publicado como código abierto. Se guarda en tu navegador, así que se descarga una vez y después funciona sin conexión. Puedes borrarlo cuando quieras.'],
    ['¿Qué archivos puedo usar?', 'Los que tu navegador sepa reproducir: MP3 y WAV en todos, y normalmente M4A, OGG y FLAC. Las notas de voz del móvil suelen ser M4A u OGG. El límite es de una hora.'],
    ['¿Puedo transcribir cualquier conversación?', 'Depende de la ley de donde vivas y de lo que hayan aceptado los demás. Pregunta antes de grabar.'],
  ],
};
export default es;

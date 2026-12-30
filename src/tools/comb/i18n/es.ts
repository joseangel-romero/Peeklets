import type { Dict } from './en';

const es: Dict = {
  page: {
    title: 'Limpiar un CSV: duplicados, acentos, fechas y columnas | Comb',
    description: 'Arregla un CSV en tu navegador: filas repetidas, acentos rotos, fechas mezcladas, separadores y columnas. No sale de tu dispositivo.',
    h1: 'Limpia tu CSV',
    lead: 'Encuentra lo que está mal y tú decides qué arreglar. No sale de tu dispositivo.',
  },
  app: {
    drop: 'Suelta o pega aquí tu CSV', dropHere: 'Suéltalo aquí', choose: 'Elegir archivo', example: 'Probar un ejemplo', close: 'Cerrar', undo: 'Deshacer', redo: 'Rehacer',
    pasted: 'Tabla pegada', rows: ['1 fila', '{n} filas'], columns: ['1 columna', '{n} columnas'],
    tooLarge: '{name} es demasiado grande. El límite es de 25 MB.', binary: '{name} no es un archivo de texto.', excel: '{name} es un archivo de Excel. Ábrelo allí y guárdalo antes como CSV.', noTable: 'Aquí no hay ninguna tabla.',
    panel: 'Opciones', fixes: 'Arreglos', columnsTab: 'Columnas', file: 'Archivo', table: 'Tabla', download: 'Descargar',
  },
  table: { line: 'Línea', unnamed: 'Columna {n}', wide: 'Solo se muestran las primeras {n} columnas. El archivo las tendrá todas.', long: 'Solo se muestran las primeras {n} filas. El archivo las tendrá todas.', all: 'Ver todo', noRows: 'No queda ninguna fila.' },
  fixes: {
    title: 'Lo que ha encontrado Comb', clean: 'No hay nada más que reparar.', see: 'Ver', stop: 'Ocultar', remove: 'Quitar', repair: 'Reparar', cells: ['1 celda', '{n} celdas'], rows: ['1 fila', '{n} filas'], columns: ['1 columna', '{n} columnas'],
    accents: 'Acentos rotos', accentsText: '{cells}, como «{before}», que debería ser «{after}».',
    spaces: 'Espacios de más', spacesText: '{cells} con espacios al principio o al final.',
    empty: 'Filas vacías', emptyText: '{rows} sin ningún valor.',
    blank: 'Columnas vacías', blankText: '{columns} sin ningún valor.',
    uneven: 'Filas desiguales', unevenText: '{rows} con más o menos celdas que el resto. Comprueba que sus valores están en la columna correcta.',
    lost: 'Caracteres perdidos', lostText: '{cells} con caracteres que se perdieron al guardar el archivo, como «{before}». No se pueden recuperar. Si hay muchas, prueba otra codificación en Archivo.',
    quotes: 'Comillas sin cerrar', quotesText: 'Hay comillas que no se cierran en la línea {lines}. Se han dejado como texto para no perder las filas siguientes.',
    single: 'Solo hay una columna', singleText: 'Si esperabas más, elige otro separador en Archivo.',
    skipped: 'Título encima de la tabla', skippedText: 'No se incluye lo que hay antes de los nombres de las columnas: {rows}. Puedes cambiarlo en Archivo.',
    repeated: 'Filas repetidas', by: 'Iguales en', whole: 'Toda la fila', repeatedText: '{rows} para quitar. Se queda la primera de cada grupo.', noRepeated: 'Ninguna.',
    dates: 'Fechas de «{column}»', datesText: '{cells} con fechas, escritas de {shapes}.', shapes: ['una forma', '{n} formas'], others: '{cells} con otra cosa, que se quedan como están.',
    doubt: '{date} es el', twoDigits: 'Los años de dos cifras se toman entre {from} y {to}.', order: 'Elige antes qué significa {date}.', format: 'Escribirlas como', unify: 'Unificar', unified: 'Ya están así.',
    target: { ymd: 'año-mes-día', dmy: 'día/mes/año', mdy: 'mes/día/año' },
  },
  columns: { hint: 'Desmarca las que no necesites, y cambia los nombres o el orden.', keep: 'Conservar {name}', name: 'Nombre de la columna {n}', up: 'Mover {name} hacia atrás', down: 'Mover {name} hacia delante', all: 'Conservar todas', none: 'No conservar ninguna' },
  file: {
    opening: 'Cómo se ha leído', openingHint: 'Al cambiar esto, el archivo se lee de nuevo, sin los arreglos. Puedes deshacerlo.', encoding: 'Codificación', separator: 'Separador', names: 'Nombres de las columnas', noNames: 'No tiene', row: 'Fila {n}: {text}',
    saving: 'Cómo se guarda', same: 'El mismo que el original', comma: 'Coma', semicolon: 'Punto y coma', tab: 'Tabulador', bar: 'Barra vertical',
    mark: 'Mostrar bien los acentos en Excel', markHint: 'Añade una marca al principio. Desmárcalo si otro programa muestra caracteres raros en el primer nombre.',
    protect: 'Neutralizar fórmulas', protectHint: ['1 celda empieza como una fórmula y llevará un apóstrofo.', '{n} celdas empiezan como una fórmula y llevarán un apóstrofo.'], protectNone: 'Ninguna celda empieza como una fórmula.',
    encodings: { 'utf-8': 'UTF-8', 'windows-1252': 'Europa occidental', 'windows-1250': 'Europa central', 'windows-1251': 'Cirílico', macintosh: 'Mac antiguo', 'utf-16le': 'UTF-16', 'utf-16be': 'UTF-16 (BE)' },
  },
  done: { rows: ['1 fila quitada', '{n} filas quitadas'], cells: ['1 celda reparada', '{n} celdas reparadas'], columns: ['1 columna quitada', '{n} columnas quitadas'], dates: ['1 fecha cambiada', '{n} fechas cambiadas'], read: 'Archivo leído de nuevo' },
  faqTitle: 'Preguntas',
  faq: [
    ['¿Se envía mi archivo a algún sitio?', 'No. Se abre, se arregla y se guarda en tu navegador. Tampoco se conserva: al cerrar la página, desaparece. Solo se recuerdan tus preferencias al guardar.'],
    ['¿Cambia algo por su cuenta?', 'Tus valores, no. Cada arreglo espera a que lo pulses, antes puedes ver las filas afectadas y todo se puede deshacer. El archivo original no se toca. Al guardar, las celdas que una hoja de cálculo ejecutaría como fórmula llevan un apóstrofo, salvo que lo desactives.'],
    ['¿Por qué pregunta por algunas fechas?', 'Porque 03/04 es el 3 de abril en unos países y el 4 de marzo en otros, y un error pasaría desapercibido. Si otras fechas de la columna lo aclaran, esa respuesta ya viene marcada.'],
    ['¿Por qué Excel quita los ceros iniciales de mis códigos?', 'Comb los conserva, pero Excel convierte 00123 en 123 al abrir un CSV con doble clic. Para evitarlo, importa el archivo desde la pestaña Datos y elige Texto para esa columna.'],
    ['¿Puede abrir archivos de Excel?', 'Directamente, no. En Excel, elige Guardar como y CSV UTF-8. También puedes copiar las celdas y pegarlas aquí.'],
  ],
};
export default es;

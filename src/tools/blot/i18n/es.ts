import type { Dict } from './en';

const es: Dict = {
  page: {
    title: 'Ocultar datos personales en textos, capturas y PDF, gratis y en privado | Blot',
    description: 'Encuentra y oculta correos, teléfonos, DNI, IBAN y tarjetas antes de compartir un texto, una captura o un PDF. No se sube nada.',
    h1: 'Oculta datos personales',
    lead: 'Limpia un texto, una captura o un PDF antes de compartirlo. Nada sale de tu dispositivo.',
  },
  app: {
    your: 'Tu texto', placeholder: 'Escribe o pega un texto', drop: 'Pega aquí un texto, o suelta una imagen, un PDF o un documento', dropHere: 'Suéltalo aquí', choose: 'Elegir un archivo', example: 'Probar un ejemplo', find: 'Buscar datos personales',
    close: 'Cerrar', edit: 'Editar texto', undo: 'Deshacer', redo: 'Rehacer', pasted: 'Texto pegado', panel: 'Qué se oculta', copy: 'Copiar', copied: 'Copiado', copyFailed: 'El navegador no ha permitido copiar. Selecciona el texto y cópialo tú.', download: 'Descargar', hideSelection: 'Ocultar selección',
    working: 'Buscando datos personales…', opening: 'Abriendo {name}…', page: 'Página {n} de {total}…',
    hidden: ['1 dato oculto', '{n} datos ocultos'], areas: ['1 zona tapada', '{n} zonas tapadas'],
    nothing: 'No se ha reconocido nada. Eso no significa que no haya nada: léelo antes de compartirlo.', review: 'Blot no lo reconoce todo. Lee el resultado antes de compartirlo.',
    replaceWith: 'Sustituir por', labels: 'Etiquetas', blocks: 'Bloques', also: 'Ocultar también', word: 'Un nombre o una palabra', add: 'Ocultar', remove: 'Dejar de ocultar {name}', absent: '«{name}» no está en el texto.', absentPdf: '«{name}» no está en el texto del PDF. Si lo ves, tápalo a mano.',
    addArea: 'Añadir una zona', fingers: 'Con el dedo', cover: 'Tapar', scroll: 'Desplazar', touchHint: 'Elige «Tapar» y dibuja sobre lo que quieras ocultar.', drawHint: 'Dibuja sobre lo que quieras ocultar.',
    silent: ['1 página no tiene texto en el que buscar. Revísala tú.', '{n} páginas no tienen texto en el que buscar. Revísalas tú.'],
    protected: '{name} está protegido. Escribe su contraseña para abrirlo.', wrong: 'Esa no es la contraseña de {name}. Prueba otra vez.', password: 'Contraseña', open: 'Abrir', cancel: 'Cancelar',
    saveFailed: 'No se ha podido crear el archivo. Puede que falte memoria.', exampleFailed: 'No se ha podido cargar el ejemplo. Comprueba tu conexión e inténtalo de nuevo.', altered: 'La protección contra rastreo de tu navegador altera las imágenes. Permite que esta web use los datos del lienzo e inténtalo de nuevo.',
    problems: {
      tooLarge: '{name} es demasiado grande. El límite es de 25 MB para textos y documentos, y de 100 MB para imágenes y PDF.', long: 'El texto es demasiado largo. El límite es de un millón de caracteres.', binary: '{name} no es un texto, una imagen ni un PDF.',
      noText: '{name} no tiene texto.', unreadable: 'No se ha podido abrir {name}. Puede que esté dañado.', picture: 'No se ha podido abrir {name}. Puede que esté dañado o que este navegador no conozca su formato.',
      pictureSize: '{name} es demasiado grande. El límite es de 40 megapíxeles.', pdf: 'No se ha podido abrir {name}. Puede que esté dañado.', pages: '{name} tiene demasiadas páginas. El límite es de 100. Sheaf puede separarlo.',
      start: 'No se ha podido descargar el lector de PDF. Conéctate a internet e inténtalo de nuevo.', slow: 'Este texto ha tardado demasiado en revisarse. Prueba con una parte más corta.',
    },
    kinds: { person: 'Nombres', email: 'Correos', phone: 'Teléfonos', id: 'Números de identidad', iban: 'Cuentas bancarias', card: 'Tarjetas', address: 'Direcciones', ip: 'Direcciones IP', secret: 'Contraseñas y claves', custom: 'Tus palabras' },
    tags: { person: 'Persona', email: 'Correo', phone: 'Teléfono', id: 'Identidad', iban: 'Cuenta', card: 'Tarjeta', address: 'Dirección', ip: 'IP', secret: 'Clave', custom: 'Privado' },
  },
  review: { label: 'Texto limpio', kept: 'Esto quedará a la vista. Haz clic para ocultarlo.', cut: 'Solo se muestra la primera parte. Cópialo o descárgalo para verlo entero.' },
  sheets: {
    page: 'Página {n}', area: 'Zona {n}: {kind}', remove: 'Destapar', failed: 'Esta página no se puede mostrar.',
    kinds: { person: 'nombre', email: 'correo', phone: 'teléfono', id: 'número de identidad', iban: 'cuenta bancaria', card: 'tarjeta', address: 'dirección', ip: 'dirección IP', secret: 'contraseña o clave', custom: 'tu palabra', manual: 'tapada por ti' },
  },
  faqTitle: 'Preguntas',
  faq: [
    ['¿Se sube mi texto o mi archivo?', 'No. Todo se busca y se tapa dentro de tu navegador, y no se conserva nada al cerrar la página.'],
    ['¿Lo encuentra todo?', 'No, y ningún programa lo hace. Reconoce datos con una forma conocida, como correos, teléfonos, DNI, NIE, números de la seguridad social francesa, IBAN y tarjetas, y nombres después de palabras como «Hola» o «Nombre:». Los demás nombres y detalles dependen de ti: lee siempre el resultado.'],
    ['¿Se puede recuperar lo que hay debajo de una caja negra?', 'No. Las imágenes se guardan de nuevo con la caja como parte del dibujo. En un PDF, cada página se convierte en una imagen, así que no queda texto debajo. Por eso no se puede seleccionar el texto del PDF nuevo.'],
    ['¿Por qué cajas negras y no un desenfoque?', 'A veces se puede deducir un texto desenfocado o pixelado. Una caja sólida no conserva nada de lo que había.'],
    ['¿Sirve antes de preguntar a un asistente de IA?', 'Sí. La misma persona o el mismo correo recibe siempre la misma etiqueta, como [Persona 1], así que el texto se sigue entendiendo sin los datos reales.'],
    ['¿Lee el texto de las capturas?', 'Todavía no. En imágenes y páginas escaneadas, tú eliges qué tapar.'],
  ],
};
export default es;

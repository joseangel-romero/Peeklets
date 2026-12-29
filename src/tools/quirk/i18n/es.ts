import type { Dict } from './en';

const es: Dict = {
  nav: { menu: 'Herramientas', create: 'Crear', read: 'Leer' },
  pages: {
    create: {
      title: 'Crear un código QR que no caduca, gratis y privado | Quirk',
      description: 'Crea códigos QR para enlaces, texto, wifi y contactos, con tus colores y tu logo. No caducan, no pasan por nadie y se crean en tu navegador.',
      h1: 'Crea un código QR',
      lead: 'No caduca, y lo que escribes no sale de tu dispositivo.',
    },
    read: {
      title: 'Leer un código QR de una imagen y ver adónde lleva | Quirk',
      description: 'Suelta una foto o captura con un código QR y mira qué contiene antes de abrir nada. Gratis y sin que la imagen salga de tu dispositivo.',
      h1: 'Lee un código QR',
      lead: 'Mira adónde lleva antes de abrirlo. La imagen no sale de tu dispositivo.',
    },
  },
  create: {
    kind: 'Contenido', link: 'Enlace', text: 'Texto', wifi: 'Wifi', contact: 'Contacto',
    linkLabel: 'Dirección web', textLabel: 'Texto',
    wifiName: 'Nombre de la red', wifiPassword: 'Contraseña', security: 'Seguridad', open: 'Ninguna', hidden: 'Red oculta',
    first: 'Nombre', last: 'Apellidos', phone: 'Teléfono', email: 'Correo electrónico', company: 'Empresa', website: 'Página web',
    look: 'Aspecto', dark: 'Color del código', light: 'Color del fondo', logo: 'Añadir un logo', changeLogo: 'Cambiar logo', removeLogo: 'Quitar logo', logoError: 'No se ha podido abrir {name} como imagen.',
    placeholder: 'Tu código aparecerá aquí', code: 'Código QR', example: 'Probar un ejemplo', clear: 'Borrar',
    checking: 'Comprobando que se puede leer…',
    good: 'Comprobado: se lee correctamente.',
    weak: 'Se puede leer, pero a algunos móviles les puede costar. Usa más contraste entre los colores o un texto más corto.',
    bad: 'Este código no se puede leer. El código debe ser más oscuro que el fondo y tener contraste suficiente. Si lleva logo, prueba con otro.',
    tooLong: 'Es demasiado largo para un código QR. Acórtalo, o publícalo en una web y usa el enlace.',
    wifiNote: 'Cualquiera que escanee este código puede ver la contraseña.',
    png: 'Descargar PNG', svg: 'Descargar SVG',
  },
  read: {
    drop: 'Suelta o pega una imagen con un código QR', dropHere: 'Suéltala aquí', choose: 'Elegir imagen', another: 'Otra imagen', example: 'Probar un ejemplo', startOver: 'Empezar de nuevo',
    picture: 'Imagen con los códigos encontrados', reading: 'Buscando códigos…',
    none: 'No se ha encontrado ningún código QR. Prueba con una foto más nítida, de más cerca y con el código entero.',
    error: 'No se ha podido abrir {name} como imagen.', exampleFailed: 'No se ha podido cargar el ejemplo. Comprueba tu conexión e inténtalo de nuevo.',
    one: '1 código encontrado', many: '{n} códigos encontrados',
    link: 'Enlace', text: 'Texto', wifi: 'Wifi', contact: 'Contacto',
    leads: 'Lleva a {host}', openLink: 'Abrir enlace', copy: 'Copiar', copyPassword: 'Copiar contraseña', copied: 'Copiado', copyFailed: 'El navegador ha bloqueado el acceso al portapapeles.', saveContact: 'Guardar contacto',
    network: 'Red', password: 'Contraseña', noPassword: 'Sin contraseña', hidden: 'Red oculta',
    warnings: {
      disguised: 'Cuidado: el principio de esta dirección es un señuelo. La web real es {host}.',
      lookalike: 'Cuidado: el nombre de esta web usa caracteres especiales que pueden imitar a otra.',
      short: 'Es un enlace acortado: te llevará a otra dirección que aquí no se puede ver.',
      insecure: 'Esta web no cifra la conexión. No introduzcas datos personales.',
    },
  },
  problems: {
    blocked: 'La protección contra el rastreo de tu navegador altera las imágenes. Permite que esta web use los datos de canvas e inténtalo de nuevo.',
    offline: 'No se ha podido descargar el lector de códigos. Conéctate a internet e inténtalo de nuevo.',
    failed: 'No se ha podido leer el código. Inténtalo de nuevo.',
  },
  retry: 'Reintentar',
  faqTitle: 'Preguntas',
  faq: {
    create: [
      ['¿Estos códigos caducan?', 'No. El código contiene lo que has escrito, no la dirección de un servicio que redirige a la gente. Funcionará mientras exista el enlace o la red que describe.'],
      ['¿Puedo cambiar después adónde lleva?', 'No. Para eso hace falta un servicio intermediario, que puede cobrar, registrar los escaneos o cerrar. Si quieres poder cambiarlo, usa una dirección de tu propia web y redirígela desde allí.'],
      ['¿Se envía lo que escribo?', 'No. El código se crea en tu navegador. Los enlaces, contraseñas y contactos no se envían ni se guardan.'],
      ['¿PNG o SVG?', 'PNG funciona en todas partes, también en documentos y mensajes. SVG se ve nítido a cualquier tamaño, así que es la mejor opción para imprimir.'],
      ['¿A qué tamaño lo imprimo?', 'Al menos 2 cm de ancho para leerlo de cerca y, en carteles, más o menos una décima parte de la distancia: 30 cm para leerlo a 3 metros. Conserva el margen vacío de alrededor y pruébalo con un móvil antes de imprimir muchas copias.'],
    ],
    read: [
      ['¿Se sube mi imagen?', 'No. Se lee dentro de tu navegador y no se envía ni se guarda.'],
      ['¿Es seguro abrir el enlace?', 'Quirk muestra la dirección completa y avisa de algunos trucos habituales, pero no puede saber si una web es de fiar. Si no reconoces la dirección, no la abras.'],
      ['¿Puedo usar la cámara?', 'En un móvil, al elegir una imagen normalmente puedes hacer una foto. Quirk no lee vídeo en directo.'],
      ['¿Lee códigos de barras?', 'No, solo códigos QR, incluidos los pequeños Micro QR y los rectangulares.'],
    ],
  },
};
export default es;

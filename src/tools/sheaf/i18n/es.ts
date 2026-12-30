import type { Dict } from './en';

const es: Dict = {
  page: {
    title: 'Unir, separar, ordenar y girar páginas de PDF, gratis y en privado | Sheaf',
    description: 'Une archivos PDF, mueve, gira y elimina sus páginas, o sepáralas. Todo ocurre en tu navegador: tus documentos no se suben a ningún sitio.',
    h1: 'Organiza las páginas de tus PDF',
    lead: 'Une, separa, ordena y gira. Tus documentos no salen de tu dispositivo.',
  },
  app: {
    drop: 'Suelta aquí tus PDF', dropHere: 'Suéltalos aquí', choose: 'Elegir PDF', add: 'Añadir PDF', example: 'Probar un ejemplo', startOver: 'Empezar de nuevo',
    actions: 'Páginas seleccionadas', left: 'Girar a la izquierda', right: 'Girar a la derecha', back: 'Mover hacia atrás', forward: 'Mover hacia delante', remove: 'Eliminar', undo: 'Deshacer', redo: 'Rehacer', size: 'Tamaño',
    selected: ['1 página seleccionada', '{n} páginas seleccionadas'], all: 'Seleccionar todas', none: 'Quitar selección', count: ['1 página', '{n} páginas'], files: 'Archivos', selectFile: 'Seleccionar las páginas de {name}',
    split: 'Separar', onlySelected: 'Descargar solo las seleccionadas', selectFirst: 'Selecciona algunas páginas para descargar solo esas.', every: 'Un PDF cada', everyPages: 'páginas', zip: 'Descargar ZIP',
    download: 'Descargar PDF', opening: 'Abriendo {name}…', saving: 'Creando el PDF…', savingPart: 'Creando {n} de {total}…', empty: 'No queda ninguna página. Deshaz el cambio o añade otro PDF.',
    protected: '{name} está protegido. Escribe su contraseña para abrirlo.', wrong: 'Esa no es la contraseña de {name}. Prueba otra vez.', password: 'Contraseña', open: 'Abrir', skip: 'No incluirlo',
    signed: '{name} tiene una firma digital. El PDF nuevo no valdrá como documento firmado: conserva el original.',
    restricted: 'El autor de {name} limitó los cambios que se pueden hacer. Comprueba que tienes permiso.',
    keeps: 'El PDF nuevo conservará la contraseña.', loses: 'El PDF nuevo no tendrá contraseña, porque une varios archivos.',
    failed: 'No se ha podido crear el PDF. Puede que algún archivo esté dañado o que falte memoria.', exampleFailed: 'No se ha podido cargar el ejemplo. Comprueba tu conexión e inténtalo de nuevo.',
    problems: {
      notPdf: '{name} no es un PDF.', damaged: 'No se ha podido abrir {name}. Puede que esté dañado.', form: '{name} es un formulario especial que solo puede mostrar Adobe Reader.',
      start: 'No se ha podido descargar el lector de PDF. Conéctate a internet e inténtalo de nuevo.', tooLarge: '{name} no cabe. El límite es de 300 MB en total.',
    },
  },
  pages: {
    label: 'Páginas', page: 'Página {n}', from: 'página {n} de {name}', turned: 'girada {n}°', failed: 'No se puede mostrar', one: '1 página', many: '{n} páginas',
    keys: 'Las flechas cambian de página. Espacio selecciona. Alt con flecha izquierda o derecha mueve la página. R la gira. Suprimir la elimina.',
  },
  faqTitle: 'Preguntas',
  faq: [
    ['¿Se suben mis documentos?', 'No. Se abren y se guardan dentro de tu navegador, y no se conserva nada al cerrar la página. Después de usarla con un PDF, sigue funcionando sin conexión.'],
    ['¿Cambia la calidad?', 'No. Las páginas se copian tal como son: el texto se puede seguir seleccionando y las imágenes no se vuelven a comprimir. También se conservan los marcadores, los enlaces y los formularios.'],
    ['¿Puedo usar un PDF con contraseña?', 'Sí, si la conoces. Si todas las páginas son de ese archivo, el PDF nuevo conserva la misma contraseña. Si lo unes con otros, el resultado no tiene ninguna.'],
    ['¿Qué pasa con las firmas digitales?', 'Una firma certifica el documento exactamente como se firmó. Cualquier cambio, incluso girar una página, la invalida, así que conserva el original.'],
    ['¿Cómo muevo páginas en el móvil?', 'Mantén pulsada una página hasta que se suelte y arrástrala. También puedes seleccionarla y usar las flechas de la barra.'],
  ],
};
export default es;

import type { Dict } from './en';

const es: Dict = {
  page: {
    title: 'Encontrar una hora para reunirse entre países, gratis | Hoot',
    description: 'Añade las ciudades de una reunión, compara sus horas y encuentra el horario de trabajo que comparten. Envía un enlace o guárdala en tu calendario.',
    h1: 'Encuentra una hora para reunirte',
    lead: 'Añade la ciudad de cada persona y mira qué horas vienen bien a todos.',
  },
  app: {
    add: 'Añadir ciudad o país', noCity: 'No se ha encontrado. Prueba con una ciudad más grande cercana.', full: 'Puedes comparar hasta {n} ciudades.', remove: 'Quitar {city}',
    date: 'Fecha', start: 'Inicio', length: 'Duración', minutes: '{n} min', hours: '{n} h', work: 'Horario de trabajo', workFrom: 'Horario de trabajo, desde', workTo: 'Horario de trabajo, hasta',
    title: 'Nombre de la reunión', optional: 'Opcional', meeting: 'Reunión',
    empty: 'Añade al menos dos ciudades para comparar sus horas.',
    states: { work: 'Horario de trabajo', awake: 'Fuera del horario', weekend: 'Día de descanso', night: 'Noche' },
    good: 'Viene bien a todos: es horario de trabajo en todas las ciudades.',
    awake: 'Fuera del horario de trabajo en {cities}.', weekend: 'Día de descanso en {cities}.', night: 'Es de noche en {cities}.',
    shared: 'Todos están trabajando', none: 'Este día no hay horas de trabajo en común.', best: 'Elegir la hora más razonable', isBest: 'Esta es la hora más razonable.',
    yours: 'En tu zona horaria: {time}.', change: 'Ese día cambia la hora en {cities}.',
    example: 'Probar un ejemplo', clear: 'Borrar', calendar: 'Descargar para el calendario', link: 'Copiar enlace', copied: 'Enlace copiado', copyFailed: 'El navegador ha bloqueado el portapapeles. Copia el enlace desde la barra de direcciones.',
    badLink: 'Este enlace está incompleto o dañado. Pídelo de nuevo o empieza aquí.',
    drag: 'Haz clic o arrastra sobre las horas para elegir otra.',
  },
  faqTitle: 'Preguntas',
  faq: [
    ['¿Tiene en cuenta los cambios de hora?', 'Sí. Las horas se calculan para la fecha que eliges, así que son correctas incluso en las semanas en que unos países ya han cambiado la hora y otros no.'],
    ['¿Qué contiene el enlace?', 'Las ciudades, la fecha, la hora y el nombre de la reunión. Van después del signo #, una parte de la dirección que los navegadores no envían al servidor. Quien reciba el enlace puede leerlos.'],
    ['¿Cómo la añado a mi calendario?', 'Descarga el archivo y ábrelo con Google Calendar, Outlook, Calendario de Apple o cualquier otro. Cada persona verá la reunión en su propia zona horaria.'],
    ['Mi ciudad no aparece. ¿Qué hago?', 'Busca tu país o una ciudad más grande que tenga la misma hora.'],
    ['¿Conoce los días festivos?', 'No. Tiene en cuenta los fines de semana, también los de los países que descansan viernes y sábado, pero no los festivos.'],
  ],
};
export default es;

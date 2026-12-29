import type { Text } from '@/site/i18n';
import type { Kind } from '@/site/tools';

export const texts = {
  title: { en: 'Peeklets | Small private tools for everyday files', es: 'Peeklets | Pequeñas herramientas privadas para tus archivos', fr: 'Peeklets | Petits outils privés pour vos fichiers' },
  description: {
    en: 'Small tools that each do one thing: compare, shrink, tidy or convert. They run in your browser, with no account and no uploads.',
    es: 'Pequeñas herramientas que hacen una sola cosa: comparar, reducir, ordenar o convertir. Funcionan en tu navegador, sin cuenta y sin subir archivos.',
    fr: 'De petits outils qui font chacun une seule chose : comparer, alléger, ranger ou convertir. Dans votre navigateur, sans compte ni envoi de fichiers.',
  },
  h1: { en: 'Little tools that pop up when you need them', es: 'Pequeñas herramientas que se asoman cuando las necesitas', fr: 'De petits outils qui pointent leur nez au bon moment' },
  lead: {
    en: 'Each one does a single thing, right in your browser. Your files never leave your device.',
    es: 'Cada una hace una sola cosa, dentro de tu navegador. Tus archivos no salen de tu dispositivo.',
    fr: 'Chacun fait une seule chose, dans votre navigateur. Vos fichiers ne quittent pas votre appareil.',
  },
  ask: { en: 'What do you have at hand?', es: '¿Qué tienes entre manos?', fr: 'Qu’avez-vous sous la main ?' },
  hint: { en: 'Choose one, or drop a file anywhere to see who can help.', es: 'Elige una opción o suelta un archivo en la página para ver quién puede ayudarte.', fr: 'Choisissez, ou déposez un fichier sur la page pour voir qui peut vous aider.' },
  tap: { en: 'Choose one to see who can help.', es: 'Elige una opción para ver quién puede ayudarte.', fr: 'Choisissez pour voir qui peut vous aider.' },
  drop: { en: 'Drop it. Only its name is checked.', es: 'Suéltalo. Solo se mira su nombre.', fr: 'Déposez-le. Seul son nom est lu.' },
  unknown: { en: 'Nobody here knows that kind of file yet.', es: 'Aquí nadie conoce todavía ese tipo de archivo.', fr: 'Personne ici ne connaît encore ce type de fichier.' },
  one: { en: '1 tool for this', es: '1 herramienta para esto', fr: '1 outil pour cela' },
  many: { en: '{n} tools for this', es: '{n} herramientas para esto', fr: '{n} outils pour cela' },
  ready: { en: '{n} ready to use', es: 'disponibles ahora: {n}', fr: 'disponibles maintenant : {n}' },
  none: { en: 'still under construction', es: 'aún en construcción', fr: 'encore en construction' },
  all: { en: 'Show all', es: 'Ver todas', fr: 'Tout afficher' },
  tools: { en: 'Meet the family', es: 'Conoce a la familia', fr: 'Rencontrez la famille' },
  open: { en: 'Open {name}', es: 'Abrir {name}', fr: 'Ouvrir {name}' },
  building: { en: 'Under construction', es: 'En construcción', fr: 'En construction' },
  lostTitle: { en: 'There is nobody on this page', es: 'En esta página no hay nadie', fr: 'Il n’y a personne sur cette page' },
  lostBack: { en: 'Back to the tools', es: 'Volver a las herramientas', fr: 'Retour aux outils' },
} satisfies Record<string, Text>;

export const kindNames: Record<Kind, Text> = {
  image: { en: 'An image', es: 'Una imagen', fr: 'Une image' },
  pdf: { en: 'A PDF', es: 'Un PDF', fr: 'Un PDF' },
  word: { en: 'A Word file', es: 'Un Word', fr: 'Un fichier Word' },
  text: { en: 'Text or code', es: 'Texto o código', fr: 'Du texte ou du code' },
  csv: { en: 'A CSV table', es: 'Una tabla CSV', fr: 'Un tableau CSV' },
  json: { en: 'JSON', es: 'Un JSON', fr: 'Du JSON' },
  audio: { en: 'A recording', es: 'Una grabación', fr: 'Un enregistrement' },
  link: { en: 'A link', es: 'Un enlace', fr: 'Un lien' },
  meeting: { en: 'A meeting', es: 'Una reunión', fr: 'Une réunion' },
};

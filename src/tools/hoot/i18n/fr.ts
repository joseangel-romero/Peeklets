import type { Dict } from './en';

const fr: Dict = {
  page: {
    title: 'Trouver une heure de réunion entre plusieurs pays | Hoot',
    description: 'Ajoutez les villes d’une réunion, comparez leurs heures et trouvez les heures de travail communes. Envoyez un lien ou ajoutez-la à votre agenda.',
    h1: 'Trouvez une heure pour vous réunir',
    lead: 'Ajoutez la ville de chaque personne et voyez quelles heures conviennent à tous.',
  },
  app: {
    add: 'Ajouter une ville ou un pays', noCity: 'Aucune ville trouvée. Essayez une plus grande ville proche.', full: 'Vous pouvez comparer jusqu’à {n} villes.', remove: 'Retirer {city}',
    date: 'Date', start: 'Début', length: 'Durée', minutes: '{n} min', hours: '{n} h', work: 'Heures de travail', workFrom: 'Heures de travail, de', workTo: 'Heures de travail, à',
    title: 'Nom de la réunion', optional: 'Facultatif', meeting: 'Réunion',
    empty: 'Ajoutez au moins deux villes pour comparer leurs heures.',
    states: { work: 'Heures de travail', awake: 'Hors des heures de travail', weekend: 'Jour de repos', night: 'Nuit' },
    good: 'Cela convient à tous : ce sont des heures de travail dans chaque ville.',
    awake: 'Hors des heures de travail : {cities}.', weekend: 'Jour de repos : {cities}.', night: 'Il fait nuit : {cities}.',
    shared: 'Tout le monde travaille', none: 'Aucune heure de travail commune ce jour-là.', best: 'Choisir l’heure la plus raisonnable', isBest: 'C’est l’heure la plus raisonnable.',
    yours: 'Dans votre fuseau horaire : {time}.', change: 'Changement d’heure ce jour-là : {cities}.',
    example: 'Essayer un exemple', clear: 'Effacer', calendar: 'Télécharger pour l’agenda', link: 'Copier le lien', copied: 'Lien copié', copyFailed: 'Le navigateur a bloqué le presse-papiers. Copiez le lien depuis la barre d’adresse.',
    badLink: 'Ce lien est incomplet ou endommagé. Redemandez-le, ou commencez ici.',
    drag: 'Cliquez ou faites glisser sur les heures pour en choisir une autre.',
  },
  faqTitle: 'Questions',
  faq: [
    ['Les changements d’heure sont-ils pris en compte ?', 'Oui. Les heures sont calculées pour la date choisie : elles sont justes même les semaines où certains pays ont changé d’heure et d’autres non.'],
    ['Que contient le lien ?', 'Les villes, la date, l’heure et le nom de la réunion. Ils se trouvent après le signe #, une partie de l’adresse que les navigateurs n’envoient pas au serveur. Toute personne qui reçoit le lien peut les lire.'],
    ['Comment l’ajouter à mon agenda ?', 'Téléchargez le fichier et ouvrez-le avec Google Agenda, Outlook, Calendrier d’Apple ou un autre. Chacun verra la réunion dans son propre fuseau horaire.'],
    ['Ma ville n’apparaît pas. Que faire ?', 'Cherchez votre pays, ou une plus grande ville qui a la même heure.'],
    ['Connaît-il les jours fériés ?', 'Non. Il tient compte des week-ends, y compris dans les pays où l’on se repose le vendredi et le samedi, mais pas des jours fériés.'],
  ],
};
export default fr;

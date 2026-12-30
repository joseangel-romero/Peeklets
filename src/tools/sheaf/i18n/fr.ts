import type { Dict } from './en';

const fr: Dict = {
  page: {
    title: 'Fusionner, séparer, trier et pivoter des pages PDF, gratuit et privé | Sheaf',
    description: 'Réunissez des fichiers PDF, déplacez, pivotez et supprimez leurs pages, ou séparez-les. Tout se passe dans votre navigateur : vos documents ne sont jamais envoyés.',
    h1: 'Organisez les pages de vos PDF',
    lead: 'Réunissez, séparez, triez et pivotez. Vos documents ne quittent pas votre appareil.',
  },
  app: {
    drop: 'Déposez vos PDF ici', dropHere: 'Déposez-les ici', choose: 'Choisir des PDF', add: 'Ajouter un PDF', example: 'Essayer un exemple', startOver: 'Recommencer',
    actions: 'Pages sélectionnées', left: 'Pivoter à gauche', right: 'Pivoter à droite', back: 'Reculer', forward: 'Avancer', remove: 'Supprimer', undo: 'Annuler', redo: 'Rétablir', size: 'Taille',
    selected: ['1 page sélectionnée', '{n} pages sélectionnées'], all: 'Tout sélectionner', none: 'Tout désélectionner', count: ['1 page', '{n} pages'], files: 'Fichiers', selectFile: 'Sélectionner les pages de {name}',
    split: 'Séparer', onlySelected: 'Télécharger seulement la sélection', selectFirst: 'Sélectionnez des pages pour ne télécharger que celles-ci.', every: 'Un PDF toutes les', everyPages: 'pages', zip: 'Télécharger le ZIP',
    download: 'Télécharger le PDF', opening: 'Ouverture de {name}…', saving: 'Création du PDF…', savingPart: 'Création de {n} sur {total}…', empty: 'Il ne reste aucune page. Annulez ou ajoutez un autre PDF.',
    protected: '{name} est protégé. Saisissez son mot de passe pour l’ouvrir.', wrong: 'Ce n’est pas le mot de passe de {name}. Réessayez.', password: 'Mot de passe', open: 'Ouvrir', skip: 'Ne pas l’inclure',
    signed: '{name} porte une signature numérique. Le nouveau PDF ne sera plus valable comme document signé : gardez l’original.',
    restricted: 'L’auteur de {name} a limité les modifications possibles. Vérifiez que vous en avez le droit.',
    keeps: 'Le nouveau PDF gardera le mot de passe.', loses: 'Le nouveau PDF n’aura pas de mot de passe, car il réunit plusieurs fichiers.',
    failed: 'Le PDF n’a pas pu être créé. Un des fichiers est peut-être abîmé, ou la mémoire est insuffisante.', exampleFailed: 'L’exemple n’a pas pu être chargé. Vérifiez votre connexion et réessayez.',
    problems: {
      notPdf: '{name} n’est pas un PDF.', damaged: '{name} n’a pas pu être ouvert. Il est peut-être abîmé.', form: '{name} est un formulaire spécial que seul Adobe Reader peut afficher.',
      start: 'Le lecteur de PDF n’a pas pu être téléchargé. Connectez-vous à internet et réessayez.', tooLarge: '{name} ne rentre pas. La limite est de 300 Mo au total.',
    },
  },
  pages: {
    label: 'Pages', page: 'Page {n}', from: 'page {n} de {name}', turned: 'pivotée de {n}°', failed: 'Affichage impossible', one: '1 page', many: '{n} pages',
    keys: 'Les flèches changent de page. Espace sélectionne. Alt avec flèche gauche ou droite déplace la page. R la pivote. Suppr la supprime.',
  },
  faqTitle: 'Questions',
  faq: [
    ['Mes documents sont-ils envoyés ?', 'Non. Ils sont ouverts et enregistrés dans votre navigateur, et rien n’est conservé quand vous fermez la page. Après une première utilisation avec un PDF, elle fonctionne sans connexion.'],
    ['La qualité change-t-elle ?', 'Non. Les pages sont copiées telles quelles : le texte reste sélectionnable et les images ne sont pas recompressées. Les signets, les liens et les formulaires sont conservés aussi.'],
    ['Puis-je utiliser un PDF avec mot de passe ?', 'Oui, si vous le connaissez. Si toutes les pages viennent de ce fichier, le nouveau PDF garde le même mot de passe. Si vous le réunissez avec d’autres, le résultat n’en a pas.'],
    ['Que deviennent les signatures numériques ?', 'Une signature certifie le document exactement tel qu’il a été signé. Toute modification, même pivoter une page, la rend invalide : gardez donc l’original.'],
    ['Comment déplacer des pages sur un téléphone ?', 'Maintenez une page jusqu’à ce qu’elle se détache, puis faites-la glisser. Vous pouvez aussi la sélectionner et utiliser les flèches de la barre.'],
  ],
};
export default fr;

import type { Dict } from './en';

const fr: Dict = {
  page: {
    title: 'Masquer les données personnelles d’un texte, d’une capture ou d’un PDF | Blot',
    description: 'Trouvez et masquez e-mails, téléphones, numéros d’identité, IBAN et cartes avant de partager un texte, une capture ou un PDF. Rien n’est envoyé.',
    h1: 'Masquez les données personnelles',
    lead: 'Nettoyez un texte, une capture ou un PDF avant de le partager. Rien ne quitte votre appareil.',
  },
  app: {
    your: 'Votre texte', placeholder: 'Écrivez ou collez un texte', drop: 'Collez un texte ici, ou déposez une image, un PDF ou un document', dropHere: 'Déposez-le ici', choose: 'Choisir un fichier', example: 'Essayer un exemple', find: 'Chercher les données',
    close: 'Fermer', edit: 'Modifier le texte', undo: 'Annuler', redo: 'Rétablir', pasted: 'Texte collé', panel: 'Ce qui est masqué', copy: 'Copier', copied: 'Copié', copyFailed: 'Le navigateur n’a pas autorisé la copie. Sélectionnez le texte et copiez-le vous-même.', download: 'Télécharger', hideSelection: 'Masquer la sélection',
    working: 'Recherche de données personnelles…', opening: 'Ouverture de {name}…', page: 'Page {n} sur {total}…',
    hidden: ['1 donnée masquée', '{n} données masquées'], areas: ['1 zone couverte', '{n} zones couvertes'],
    nothing: 'Rien n’a été reconnu. Cela ne veut pas dire qu’il n’y a rien : relisez avant de partager.', review: 'Blot ne reconnaît pas tout. Relisez le résultat avant de le partager.',
    replaceWith: 'Remplacer par', labels: 'Étiquettes', blocks: 'Blocs', also: 'Masquer aussi', word: 'Un nom ou un mot', add: 'Masquer', remove: 'Ne plus masquer {name}', absent: '« {name} » n’est pas dans le texte.', absentPdf: '« {name} » n’est pas dans le texte du PDF. Si vous le voyez, couvrez-le à la main.',
    addArea: 'Ajouter une zone', fingers: 'Avec le doigt', cover: 'Couvrir', scroll: 'Défiler', touchHint: 'Choisissez « Couvrir » et dessinez sur ce que vous voulez masquer.', drawHint: 'Dessinez sur ce que vous voulez masquer.',
    silent: ['1 page n’a pas de texte où chercher. Vérifiez-la vous-même.', '{n} pages n’ont pas de texte où chercher. Vérifiez-les vous-même.'],
    protected: '{name} est protégé. Saisissez son mot de passe pour l’ouvrir.', wrong: 'Ce n’est pas le mot de passe de {name}. Réessayez.', password: 'Mot de passe', open: 'Ouvrir', cancel: 'Annuler',
    saveFailed: 'Le fichier n’a pas pu être créé. La mémoire est peut-être insuffisante.', exampleFailed: 'L’exemple n’a pas pu être chargé. Vérifiez votre connexion et réessayez.', altered: 'La protection contre le pistage de votre navigateur altère les images. Autorisez ce site à utiliser les données du canevas et réessayez.',
    problems: {
      tooLarge: '{name} est trop volumineux. La limite est de 25 Mo pour les textes et documents, et de 100 Mo pour les images et les PDF.', long: 'Le texte est trop long. La limite est d’un million de caractères.', binary: '{name} n’est ni un texte, ni une image, ni un PDF.',
      noText: '{name} ne contient pas de texte.', unreadable: '{name} n’a pas pu être ouvert. Il est peut-être abîmé.', picture: '{name} n’a pas pu être ouvert. Il est peut-être abîmé, ou dans un format inconnu de ce navigateur.',
      pictureSize: '{name} est trop grand. La limite est de 40 mégapixels.', pdf: '{name} n’a pas pu être ouvert. Il est peut-être abîmé.', pages: '{name} a trop de pages. La limite est de 100. Sheaf peut le séparer.',
      start: 'Le lecteur de PDF n’a pas pu être téléchargé. Connectez-vous à internet et réessayez.', slow: 'La vérification de ce texte a pris trop de temps. Essayez avec une partie plus courte.',
    },
    kinds: { person: 'Noms', email: 'E-mails', phone: 'Téléphones', id: 'Numéros d’identité', iban: 'Comptes bancaires', card: 'Cartes', address: 'Adresses', ip: 'Adresses IP', secret: 'Mots de passe et clés', custom: 'Vos mots' },
    tags: { person: 'Personne', email: 'E-mail', phone: 'Téléphone', id: 'Identité', iban: 'Compte', card: 'Carte', address: 'Adresse', ip: 'IP', secret: 'Clé', custom: 'Privé' },
  },
  review: { label: 'Texte nettoyé', kept: 'Ceci restera visible. Cliquez pour le masquer.', cut: 'Seule la première partie est affichée. Copiez-le ou téléchargez-le pour tout voir.' },
  sheets: {
    page: 'Page {n}', area: 'Zone {n} : {kind}', remove: 'Découvrir', failed: 'Cette page ne peut pas être affichée.',
    kinds: { person: 'nom', email: 'e-mail', phone: 'téléphone', id: 'numéro d’identité', iban: 'compte bancaire', card: 'carte', address: 'adresse', ip: 'adresse IP', secret: 'mot de passe ou clé', custom: 'votre mot', manual: 'couverte par vous' },
  },
  faqTitle: 'Questions',
  faq: [
    ['Mon texte ou mon fichier est-il envoyé ?', 'Non. Tout est cherché et couvert dans votre navigateur, et rien n’est conservé quand vous fermez la page.'],
    ['Trouve-t-il tout ?', 'Non, et aucun programme ne le fait. Il reconnaît les données de forme connue, comme les e-mails, téléphones, numéros de sécurité sociale, DNI espagnols, IBAN et cartes, et les noms après des mots comme « Bonjour » ou « Nom : ». Le reste dépend de vous : relisez toujours le résultat.'],
    ['Peut-on récupérer ce qui est sous un cadre noir ?', 'Non. Les images sont enregistrées à nouveau avec le cadre dans le dessin. Dans un PDF, chaque page devient une image : aucun texte ne reste dessous. C’est pourquoi le texte du nouveau PDF ne peut pas être sélectionné.'],
    ['Pourquoi des cadres noirs et pas un flou ?', 'Un texte flouté ou pixelisé peut parfois être deviné. Un cadre plein ne garde rien de ce qui était là.'],
    ['Est-ce utile avant d’interroger un assistant IA ?', 'Oui. La même personne ou le même e-mail reçoit toujours la même étiquette, comme [Personne 1] : le texte reste compréhensible sans les vraies données.'],
    ['Lit-il le texte des captures ?', 'Pas encore. Dans les images et les pages numérisées, vous choisissez ce qu’il faut couvrir.'],
  ],
};
export default fr;

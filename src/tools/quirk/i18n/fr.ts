import type { Dict } from './en';

const fr: Dict = {
  nav: { menu: 'Outils', create: 'Créer', read: 'Lire' },
  pages: {
    create: {
      title: 'Créer un code QR qui n’expire jamais, gratuit et privé | Quirk',
      description: 'Créez des codes QR pour liens, texte, Wi-Fi et contacts, avec vos couleurs et votre logo. Ils n’expirent pas et sont créés dans votre navigateur.',
      h1: 'Créez un code QR',
      lead: 'Il n’expire jamais, et ce que vous écrivez reste sur votre appareil.',
    },
    read: {
      title: 'Lire un code QR dans une image et voir où il mène | Quirk',
      description: 'Déposez une photo ou une capture avec un code QR et voyez ce qu’il contient avant d’ouvrir quoi que ce soit. L’image reste sur votre appareil.',
      h1: 'Lisez un code QR',
      lead: 'Voyez où il mène avant de l’ouvrir. L’image reste sur votre appareil.',
    },
  },
  create: {
    kind: 'Contenu', link: 'Lien', text: 'Texte', wifi: 'Wi-Fi', contact: 'Contact',
    linkLabel: 'Adresse web', textLabel: 'Texte',
    wifiName: 'Nom du réseau', wifiPassword: 'Mot de passe', security: 'Sécurité', open: 'Aucune', hidden: 'Réseau masqué',
    first: 'Prénom', last: 'Nom', phone: 'Téléphone', email: 'E-mail', company: 'Entreprise', website: 'Site web',
    look: 'Apparence', dark: 'Couleur du code', light: 'Couleur du fond', logo: 'Ajouter un logo', changeLogo: 'Changer le logo', removeLogo: 'Retirer le logo', logoError: '{name} n’a pas pu être ouvert comme image.',
    placeholder: 'Votre code apparaîtra ici', code: 'Code QR', example: 'Essayer un exemple', clear: 'Effacer',
    checking: 'Vérification de la lecture…',
    good: 'Vérifié : il se lit correctement.',
    weak: 'Il est lisible, mais certains téléphones peuvent avoir du mal. Augmentez le contraste entre les couleurs ou raccourcissez le texte.',
    bad: 'Ce code est illisible. Il doit être plus foncé que le fond, avec un contraste suffisant. S’il a un logo, essayez-en un autre.',
    tooLong: 'C’est trop long pour un code QR. Raccourcissez, ou publiez-le sur un site et utilisez le lien.',
    wifiNote: 'Toute personne qui scanne ce code peut voir le mot de passe.',
    png: 'Télécharger en PNG', svg: 'Télécharger en SVG',
  },
  read: {
    drop: 'Déposez ou collez une image avec un code QR', dropHere: 'Déposez-la ici', choose: 'Choisir une image', another: 'Autre image', example: 'Essayer un exemple', startOver: 'Recommencer',
    picture: 'Image avec les codes trouvés', reading: 'Recherche de codes…',
    none: 'Aucun code QR trouvé. Essayez une photo plus nette, de plus près et avec le code entier.',
    error: '{name} n’a pas pu être ouvert comme image.', exampleFailed: 'L’exemple n’a pas pu être chargé. Vérifiez votre connexion et réessayez.',
    one: '1 code trouvé', many: '{n} codes trouvés',
    link: 'Lien', text: 'Texte', wifi: 'Wi-Fi', contact: 'Contact',
    leads: 'Il mène à {host}', openLink: 'Ouvrir le lien', copy: 'Copier', copyPassword: 'Copier le mot de passe', copied: 'Copié', copyFailed: 'Le navigateur a bloqué l’accès au presse-papiers.', saveContact: 'Enregistrer le contact',
    network: 'Réseau', password: 'Mot de passe', noPassword: 'Sans mot de passe', hidden: 'Réseau masqué',
    warnings: {
      disguised: 'Attention : le début de cette adresse est un leurre. Le vrai site est {host}.',
      lookalike: 'Attention : le nom de ce site utilise des caractères spéciaux qui peuvent en imiter un autre.',
      short: 'C’est un lien raccourci : il vous mènera à une autre adresse, invisible ici.',
      insecure: 'Ce site ne chiffre pas la connexion. N’y saisissez pas de données personnelles.',
    },
  },
  problems: {
    blocked: 'La protection contre le pistage de votre navigateur altère les images. Autorisez ce site à utiliser les données de canvas et réessayez.',
    offline: 'Le lecteur de codes n’a pas pu être téléchargé. Connectez-vous à internet et réessayez.',
    failed: 'Le code n’a pas pu être lu. Réessayez.',
  },
  retry: 'Réessayer',
  faqTitle: 'Questions',
  faq: {
    create: [
      ['Ces codes expirent-ils ?', 'Non. Le code contient ce que vous avez écrit, et non l’adresse d’un service qui redirige les gens. Il fonctionnera tant que le lien ou le réseau qu’il décrit existe.'],
      ['Puis-je changer sa destination plus tard ?', 'Non. Il faudrait un service intermédiaire, qui peut devenir payant, suivre les scans ou fermer. Pour pouvoir la changer, utilisez une adresse de votre propre site et redirigez-la vous-même.'],
      ['Ce que j’écris est-il envoyé ?', 'Non. Le code est créé dans votre navigateur. Les liens, mots de passe et contacts ne sont ni envoyés ni enregistrés.'],
      ['PNG ou SVG ?', 'Le PNG fonctionne partout, y compris dans les documents et les messages. Le SVG reste net à toutes les tailles : c’est le meilleur choix pour l’impression.'],
      ['À quelle taille l’imprimer ?', 'Au moins 2 cm de large pour une lecture de près et, sur une affiche, environ un dixième de la distance : 30 cm pour une lecture à 3 mètres. Gardez la marge vide autour, et testez-le avec un téléphone avant d’en imprimer beaucoup.'],
    ],
    read: [
      ['Mon image est-elle envoyée ?', 'Non. Elle est lue dans votre navigateur et n’est ni envoyée ni enregistrée.'],
      ['Puis-je ouvrir le lien sans risque ?', 'Quirk affiche l’adresse complète et signale quelques pièges courants, mais ne peut pas savoir si un site est honnête. Si vous ne reconnaissez pas l’adresse, ne l’ouvrez pas.'],
      ['Puis-je utiliser l’appareil photo ?', 'Sur un téléphone, choisir une image permet en général de prendre une photo. Quirk ne lit pas la vidéo en direct.'],
      ['Lit-il les codes-barres ?', 'Non, seulement les codes QR, y compris les petits Micro QR et les rectangulaires.'],
    ],
  },
};
export default fr;

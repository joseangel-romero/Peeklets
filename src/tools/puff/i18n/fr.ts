import type { Dict } from './en';

const fr: Dict = {
  page: {
    title: 'Compresser et convertir des images : JPEG, PNG, WebP et AVIF | Puff',
    description: 'Allégez vos images, changez leur format ou leur taille et supprimez la position et les autres métadonnées. Gratuit, sans compte, dans votre navigateur.',
    h1: 'Allégez vos images',
    lead: 'Réduisez, convertissez et nettoyez vos images. Rien n’est envoyé.',
  },
  app: {
    drop: 'Déposez ou collez vos images', dropHere: 'Déposez-les ici', choose: 'Choisir des images', add: 'Ajouter des images', example: 'Essayer un exemple', startOver: 'Recommencer',
    format: 'Format', keep: 'Original', quality: 'Qualité', maxSize: 'Taille maximale', maxWidth: 'Largeur maximale en pixels', maxHeight: 'Hauteur maximale en pixels', any: 'Libre',
    pngHint: 'Le PNG conserve chaque pixel et n’a donc pas de réglage de qualité. WebP et AVIF sont en général bien plus légers.',
    images: 'Images', show: 'Comparer {name}', download: 'Télécharger {name}', remove: 'Retirer {name}',
    before: 'Avant', after: 'Après', position: 'Position du séparateur', zoom: 'Zoom', zoomFit: 'Ajuster', zoomFull: 'Taille réelle',
    waiting: 'En attente', working: 'En cours…', progress: 'En cours : {n} sur {total} prêtes', total: '{before} → {after}',
    location: 'Position supprimée', kept: 'Elle était déjà bien compressée : les métadonnées ont été supprimées sans toucher aux pixels.',
    downloadOne: 'Télécharger', downloadAll: 'Tout télécharger', zipFailed: 'Le fichier ZIP n’a pas pu être créé. Téléchargez les images une par une.',
    exampleFailed: 'L’exemple n’a pas pu être chargé. Vérifiez votre connexion et réessayez.',
    rejected: {
      unsupported: '{name} n’est pas une image JPEG, PNG, WebP ou AVIF.',
      heic: '{name} est une photo HEIC, que Puff ne sait pas encore ouvrir. Sur un iPhone, vous pouvez l’exporter en JPEG.',
      animated: '{name} est animée, et la conversion n’en garderait qu’une seule image.',
      tooLarge: '{name} est trop grande pour être ouverte dans le navigateur (limite : 64 mégapixels).',
      damaged: '{name} n’a pas pu être ouverte. Elle est peut-être endommagée.',
    },
    problems: {
      damaged: 'Cette image n’a pas pu être ouverte. Elle est peut-être endommagée.',
      blocked: 'La protection contre le pistage de votre navigateur altère les images. Autorisez ce site à utiliser les données de canvas et réessayez.',
      offline: 'Le convertisseur de ce format n’a pas pu être téléchargé. Connectez-vous à internet et réessayez.',
      timeout: 'L’opération a pris trop de temps et a été arrêtée. Essayez une taille plus petite ou un autre format.',
      failed: 'Cette image n’a pas pu être convertie. Elle demande peut-être plus de mémoire que le navigateur n’en permet ; essayez une taille plus petite.',
    },
    retry: 'Réessayer',
  },
  faqTitle: 'Questions',
  faq: [
    ['Mes images sont-elles envoyées ?', 'Non. Elles sont converties dans votre navigateur et ne sont ni envoyées ni enregistrées où que ce soit. Une fois la page ouverte, elle fonctionne aussi sans connexion. L’AVIF demande un téléchargement plus lourd, conservé dès la première utilisation.'],
    ['Que supprime-t-on exactement ?', 'La position, la date, l’appareil, l’auteur, les commentaires, les vignettes et toute autre donnée enregistrée à côté de l’image. Les photos pivotées restent à l’endroit. L’image elle-même ne change pas : ce qu’on y voit y est toujours.'],
    ['Quel format choisir ?', 'Le JPEG s’ouvre partout. Le WebP est plus léger et fonctionne dans tous les navigateurs actuels. L’AVIF est en général le plus léger, mais il est plus long à créer et certains logiciels ne l’ouvrent pas. Le PNG convient aux dessins et aux captures qui doivent rester exacts.'],
    ['Pourquoi une image n’est-elle pas plus légère ?', 'Elle était déjà bien compressée. Si vous gardez le format et la taille, Puff ne renvoie jamais un JPEG, PNG ou WebP plus lourd : il supprime seulement les métadonnées. Baissez la qualité ou la taille, ou essayez un autre format.'],
    ['Puis-je ouvrir des photos HEIC ?', 'Pas encore. Sur un iPhone, choisissez Réglages > Appareil photo > Formats > Le plus compatible pour prendre vos photos en JPEG.'],
  ],
};
export default fr;

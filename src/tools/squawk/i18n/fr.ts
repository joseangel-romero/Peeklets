import type { Dict } from './en';

const fr: Dict = {
  page: {
    title: 'Transcrire un audio en texte et sous-titres, gratuit et privé | Squawk',
    description: 'Transcrivez un enregistrement dans votre navigateur, corrigez le texte et enregistrez-le en document ou en sous-titres. L’audio n’est jamais envoyé.',
    h1: 'Transcrivez un audio en texte',
    lead: 'Transcrivez un enregistrement et corrigez-le. L’audio ne quitte pas votre appareil.',
  },
  app: {
    drop: 'Déposez un enregistrement ici', dropHere: 'Déposez-le ici', choose: 'Choisir un audio', example: 'Essayer un exemple', opening: 'Ouverture de {name}…',
    language: 'Langue', detect: 'La détecter', start: 'Transcrire', again: 'Transcrire à nouveau', stop: 'Arrêter', close: 'Fermer', undo: 'Annuler', redo: 'Rétablir', play: 'Lire', pause: 'Pause', position: 'Position',
    first: 'La première fois, un modèle vocal d’environ {size} Mo est téléchargé et gardé dans ce navigateur. De préférence en Wi-Fi.', stored: 'Le modèle vocal est déjà dans ce navigateur.', forget: 'Supprimer le modèle', forgotten: 'Le modèle a été supprimé. Il sera téléchargé à nouveau en cas de besoin.',
    mistakes: 'Il fait des erreurs, surtout avec les noms, le bruit et plusieurs voix à la fois. Relisez le texte avant de l’utiliser.',
    downloading: 'Téléchargement du modèle vocal… {n} %', starting: 'Préparation…', working: 'Transcription… {n} %', left: ['environ 1 minute restante', 'environ {n} minutes restantes'], seconds: 'moins d’une minute restante', heard: 'Langue : {name}',
    export: 'Exporter', copy: 'Copier le texte', copied: 'Copié', copyFailed: 'Le navigateur n’a pas autorisé la copie. Exportez-le en texte.', text: 'Texte (.txt)', timed: 'Texte avec horaires (.txt)', srt: 'Sous-titres (.srt)', vtt: 'Sous-titres pour le web (.vtt)',
    lines: ['1 ligne', '{n} lignes'], nothing: 'Aucune voix n’a été trouvée dans cet enregistrement. S’il y en a une, choisissez sa langue et réessayez.', partial: 'Arrêté. Voici ce qui a été transcrit.', replace: 'Vos corrections seront perdues. Recommencez pour continuer.',
    exampleFailed: 'L’exemple n’a pas pu être chargé. Vérifiez votre connexion et réessayez.',
    problems: {
      large: '{name} est trop volumineux. La limite est de 300 Mo.', long: '{name} est trop long. La limite est d’une heure.', unreadable: '{name} n’a pas pu être ouvert. Ce navigateur ne connaît peut-être pas son format. MP3 et WAV fonctionnent partout.', silent: '{name} ne contient aucun son.',
      download: 'Le modèle vocal n’a pas pu être téléchargé. Connectez-vous à internet et réessayez.', memory: 'Cet appareil n’a pas assez de mémoire libre. Fermez d’autres onglets et réessayez.', failed: 'L’enregistrement n’a pas pu être transcrit. Réessayez, ou avec un plus court.',
    },
  },
  lines: { label: 'Transcription', line: 'Texte à {time}', play: 'Lire à partir de {time}', keys: 'Entrée coupe une ligne. Retour arrière au début la joint à la précédente.' },
  faqTitle: 'Questions',
  faq: [
    ['Mon enregistrement est-il envoyé ?', 'Non. Le modèle vocal fonctionne dans votre navigateur. C’est le modèle qui est téléchargé ; votre audio n’est ni envoyé ni gardé.'],
    ['Combien de temps faut-il ?', 'Sur un ordinateur récent, bien moins que la durée de l’enregistrement. Un téléphone modeste peut avoir besoin d’autant de temps, ou plus. Gardez cette page ouverte et visible jusqu’à la fin.'],
    ['Est-ce précis ?', 'Avec une voix claire, il fait peu d’erreurs. C’est moins bon avec du bruit, de la musique, des accents marqués, des noms rares ou plusieurs personnes à la fois, et il n’indique pas qui parle. Pendant les longs silences, il peut écrire ce que personne n’a dit : relisez le texte.'],
    ['Pourquoi un téléchargement si lourd ?', 'C’est le modèle qui reconnaît la voix : Whisper, créé par OpenAI et publié en open source. Il est gardé dans votre navigateur : il est téléchargé une fois, puis fonctionne sans connexion. Vous pouvez le supprimer à tout moment.'],
    ['Quels fichiers puis-je utiliser ?', 'Ceux que votre navigateur sait lire : MP3 et WAV partout, et en général M4A, OGG et FLAC. Les mémos vocaux des téléphones sont souvent en M4A ou OGG. La limite est d’une heure.'],
    ['Puis-je transcrire n’importe quelle conversation ?', 'Cela dépend de la loi de votre pays et de ce que les autres ont accepté. Demandez avant d’enregistrer.'],
  ],
};
export default fr;

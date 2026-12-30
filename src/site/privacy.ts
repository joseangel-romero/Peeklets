import type { Lang } from './i18n';

interface Privacy { h1: string; description: string; lead: string; sections: [string, string][] }

export const privacy: Record<Lang, Privacy> = {
  en: {
    description: 'How Peeklets handles your text, files and images: on your device, with no accounts, cookies or analytics.',
    h1: 'Privacy',
    lead: 'Peeklets has no server that receives your content.',
    sections: [
      ['Your content', 'Texts, documents, images and recordings are processed in your browser. They are not sent to Peeklets or to anyone else.'],
      ['What is stored', 'Your settings, the cities you use in Hoot and your comparison history, including text read from documents, are saved in this browser so you can come back to them. You can turn the history off or delete it from the History panel. Squawk also stores its speech model, which has nothing of yours and can be deleted there. Images, recordings and what you write in Blot are never saved.'],
      ['Share links', 'A share link contains what you share: both texts in Diffalyze, or the meeting in Hoot. It sits after the # sign, a part of the address that browsers do not send to the server. Anyone who receives the link can read it, and it may stay in browser history or chat logs.'],
      ['Cookies and analytics', 'Peeklets uses neither, and loads no third-party scripts or fonts.'],
      ['Hosting', 'The site is served by GitHub Pages. Like any web host, GitHub receives your IP address when you load a page.'],
    ],
  },
  es: {
    description: 'Cómo trata Peeklets tus textos, archivos e imágenes: en tu dispositivo, sin cuentas, cookies ni analítica.',
    h1: 'Privacidad',
    lead: 'Peeklets no tiene ningún servidor que reciba tu contenido.',
    sections: [
      ['Tu contenido', 'Los textos, documentos, imágenes y grabaciones se procesan en tu navegador. No se envían a Peeklets ni a nadie más.'],
      ['Lo que se guarda', 'Tus ajustes, las ciudades que usas en Hoot y el historial de comparaciones, incluido el texto leído de documentos, se guardan en este navegador para que puedas volver a ellos. Puedes desactivar o borrar el historial desde el panel Historial. Squawk guarda además su modelo de voz, que no contiene nada tuyo y se puede borrar allí. Las imágenes, las grabaciones y lo que escribes en Blot nunca se guardan.'],
      ['Enlaces para compartir', 'Un enlace contiene lo que compartes: los dos textos en Diffalyze o la reunión en Hoot. Va después del signo #, una parte de la dirección que los navegadores no envían al servidor. Quien reciba el enlace puede leerlo, y puede quedar en historiales de navegación o de chat.'],
      ['Cookies y analítica', 'Peeklets no usa ninguna de las dos, ni carga scripts o fuentes de terceros.'],
      ['Alojamiento', 'La web se sirve desde GitHub Pages. Como cualquier alojamiento web, GitHub recibe tu dirección IP al cargar una página.'],
    ],
  },
  fr: {
    description: 'Comment Peeklets traite vos textes, fichiers et images : sur votre appareil, sans compte, cookies ni mesure d’audience.',
    h1: 'Confidentialité',
    lead: 'Peeklets n’a aucun serveur qui reçoive vos contenus.',
    sections: [
      ['Vos contenus', 'Les textes, documents, images et enregistrements sont traités dans votre navigateur. Ils ne sont envoyés ni à Peeklets ni à qui que ce soit.'],
      ['Ce qui est enregistré', 'Vos réglages, les villes utilisées dans Hoot et l’historique de vos comparaisons, y compris le texte lu dans les documents, sont enregistrés dans ce navigateur pour que vous puissiez y revenir. Vous pouvez désactiver ou supprimer l’historique depuis le panneau Historique. Squawk garde aussi son modèle vocal, qui ne contient rien de vous et peut y être supprimé. Les images, les enregistrements audio et ce que vous écrivez dans Blot ne sont jamais gardés.'],
      ['Liens de partage', 'Un lien de partage contient ce que vous partagez : les deux textes dans Diffalyze, ou la réunion dans Hoot. Ce contenu se trouve après le signe #, une partie de l’adresse que les navigateurs n’envoient pas au serveur. Toute personne qui reçoit le lien peut le lire, et il peut rester dans un historique de navigation ou de messagerie.'],
      ['Cookies et mesure d’audience', 'Peeklets n’utilise ni l’un ni l’autre, et ne charge aucun script ni police de tiers.'],
      ['Hébergement', 'Le site est servi par GitHub Pages. Comme tout hébergeur, GitHub reçoit votre adresse IP quand vous chargez une page.'],
    ],
  },
};

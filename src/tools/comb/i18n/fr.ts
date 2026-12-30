import type { Dict } from './en';

const fr: Dict = {
  page: {
    title: 'Nettoyer un CSV : doublons, accents, dates et colonnes | Comb',
    description: 'Réparez un CSV dans votre navigateur : lignes répétées, accents abîmés, dates mélangées, séparateurs et colonnes. Il ne quitte pas votre appareil.',
    h1: 'Nettoyez votre CSV',
    lead: 'Il trouve ce qui ne va pas et vous décidez quoi réparer. Rien ne quitte votre appareil.',
  },
  app: {
    drop: 'Déposez ou collez votre CSV ici', dropHere: 'Déposez-le ici', choose: 'Choisir un fichier', example: 'Essayer un exemple', close: 'Fermer', undo: 'Annuler', redo: 'Rétablir',
    pasted: 'Tableau collé', rows: ['1 ligne', '{n} lignes'], columns: ['1 colonne', '{n} colonnes'],
    tooLarge: '{name} est trop volumineux. La limite est de 25 Mo.', binary: '{name} n’est pas un fichier texte.', excel: '{name} est un fichier Excel. Ouvrez-le dans Excel et enregistrez-le d’abord en CSV.', noTable: 'Il n’y a aucun tableau ici.',
    panel: 'Options', fixes: 'Réparations', columnsTab: 'Colonnes', file: 'Fichier', table: 'Tableau', download: 'Télécharger',
  },
  table: { line: 'Ligne', unnamed: 'Colonne {n}', wide: 'Seules les {n} premières colonnes sont affichées. Le fichier les contiendra toutes.', long: 'Seules les {n} premières lignes sont affichées. Le fichier les contiendra toutes.', all: 'Tout afficher', noRows: 'Il ne reste aucune ligne.' },
  fixes: {
    title: 'Ce que Comb a trouvé', clean: 'Il n’y a plus rien à réparer.', see: 'Voir', stop: 'Masquer', remove: 'Supprimer', repair: 'Réparer', cells: ['1 cellule', '{n} cellules'], rows: ['1 ligne', '{n} lignes'], columns: ['1 colonne', '{n} colonnes'],
    accents: 'Accents abîmés', accentsText: '{cells}, par exemple « {before} », qui devrait être « {after} ».',
    spaces: 'Espaces en trop', spacesText: '{cells} avec des espaces au début ou à la fin.',
    empty: 'Lignes vides', emptyText: '{rows} sans aucune valeur.',
    blank: 'Colonnes vides', blankText: '{columns} sans aucune valeur.',
    uneven: 'Lignes inégales', unevenText: '{rows} avec plus ou moins de cellules que les autres. Vérifiez que leurs valeurs sont dans la bonne colonne.',
    lost: 'Caractères perdus', lostText: '{cells} avec des caractères perdus à l’enregistrement du fichier, par exemple « {before} ». Ils sont irrécupérables. S’il y en a beaucoup, essayez un autre encodage dans Fichier.',
    quotes: 'Guillemets non fermés', quotesText: 'Un guillemet n’est jamais fermé à la ligne {lines}. Il est conservé comme du texte pour ne pas perdre les lignes suivantes.',
    single: 'Il n’y a qu’une colonne', singleText: 'Si vous en attendiez plus, choisissez un autre séparateur dans Fichier.',
    skipped: 'Titre au-dessus du tableau', skippedText: 'Ce qui précède les noms des colonnes n’est pas inclus : {rows}. Vous pouvez le changer dans Fichier.',
    repeated: 'Lignes répétées', by: 'Identiques dans', whole: 'Toute la ligne', repeatedText: '{rows} à supprimer. La première de chaque groupe reste.', noRepeated: 'Aucune.',
    dates: 'Dates de « {column} »', datesText: '{cells} avec des dates, écrites de {shapes}.', shapes: ['une façon', '{n} façons'], others: '{cells} avec autre chose, qui ne changent pas.',
    doubt: '{date} est le', twoDigits: 'Les années à deux chiffres sont comprises entre {from} et {to}.', order: 'Choisissez d’abord ce que signifie {date}.', format: 'Les écrire comme', unify: 'Unifier', unified: 'Elles sont déjà ainsi.',
    target: { ymd: 'année-mois-jour', dmy: 'jour/mois/année', mdy: 'mois/jour/année' },
  },
  columns: { hint: 'Décochez celles qui sont inutiles, et changez les noms ou l’ordre.', keep: 'Garder {name}', name: 'Nom de la colonne {n}', up: 'Reculer {name}', down: 'Avancer {name}', all: 'Tout garder', none: 'Ne rien garder' },
  file: {
    opening: 'Comment il a été lu', openingHint: 'Changer ceci relit le fichier, sans les réparations. Vous pouvez l’annuler.', encoding: 'Encodage', separator: 'Séparateur', names: 'Noms des colonnes', noNames: 'Il n’y en a pas', row: 'Ligne {n} : {text}',
    saving: 'Comment il est enregistré', same: 'Le même que l’original', comma: 'Virgule', semicolon: 'Point-virgule', tab: 'Tabulation', bar: 'Barre verticale',
    mark: 'Afficher correctement les accents dans Excel', markHint: 'Ajoute une marque au début. Décochez si un autre programme affiche des caractères étranges dans le premier nom.',
    protect: 'Neutraliser les formules', protectHint: ['1 cellule commence comme une formule et recevra une apostrophe.', '{n} cellules commencent comme une formule et recevront une apostrophe.'], protectNone: 'Aucune cellule ne commence comme une formule.',
    encodings: { 'utf-8': 'UTF-8', 'windows-1252': 'Europe occidentale', 'windows-1250': 'Europe centrale', 'windows-1251': 'Cyrillique', macintosh: 'Ancien Mac', 'utf-16le': 'UTF-16', 'utf-16be': 'UTF-16 (BE)' },
  },
  done: { rows: ['1 ligne supprimée', '{n} lignes supprimées'], cells: ['1 cellule réparée', '{n} cellules réparées'], columns: ['1 colonne supprimée', '{n} colonnes supprimées'], dates: ['1 date modifiée', '{n} dates modifiées'], read: 'Fichier relu' },
  faqTitle: 'Questions',
  faq: [
    ['Mon fichier est-il envoyé quelque part ?', 'Non. Il est ouvert, réparé et enregistré dans votre navigateur. Il n’est pas conservé non plus : quand vous fermez la page, il disparaît. Seules vos préférences d’enregistrement sont mémorisées.'],
    ['Change-t-il quelque chose tout seul ?', 'Vos valeurs, non. Chaque réparation attend votre clic, vous pouvez voir avant les lignes concernées et tout peut être annulé. Le fichier original n’est jamais modifié. À l’enregistrement, les cellules qu’un tableur exécuterait comme une formule reçoivent une apostrophe, sauf si vous désactivez cette option.'],
    ['Pourquoi pose-t-il une question sur certaines dates ?', 'Parce que 03/04 est le 3 avril dans certains pays et le 4 mars dans d’autres, et qu’une erreur passerait inaperçue. Si d’autres dates de la colonne donnent la réponse, elle est déjà cochée.'],
    ['Pourquoi Excel supprime-t-il les zéros au début de mes codes ?', 'Comb les conserve, mais Excel transforme 00123 en 123 quand il ouvre un CSV par double-clic. Pour l’éviter, importez le fichier depuis l’onglet Données et choisissez Texte pour cette colonne.'],
    ['Peut-il ouvrir des fichiers Excel ?', 'Pas directement. Dans Excel, choisissez Enregistrer sous puis CSV UTF-8. Vous pouvez aussi copier les cellules et les coller ici.'],
  ],
};
export default fr;

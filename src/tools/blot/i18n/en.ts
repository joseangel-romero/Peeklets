type Plural = [one: string, many: string];
const plural = (one: string, many: string): Plural => [one, many];

const en = {
  page: {
    title: 'Hide personal data in texts, screenshots and PDFs, free and private | Blot',
    description: 'Find and hide emails, phones, ID numbers, IBANs and cards before you share a text, a screenshot or a PDF. Nothing is uploaded.',
    h1: 'Hide personal data',
    lead: 'Clean a text, a screenshot or a PDF before you share it. Nothing leaves your device.',
  },
  app: {
    your: 'Your text', placeholder: 'Write or paste a text', drop: 'Paste a text here, or drop an image, a PDF or a document', dropHere: 'Drop it here', choose: 'Choose a file', example: 'Try an example', find: 'Find personal data',
    close: 'Close', edit: 'Edit text', undo: 'Undo', redo: 'Redo', pasted: 'Pasted text', panel: 'What is hidden', copy: 'Copy', copied: 'Copied', copyFailed: 'The browser did not allow copying. Select the text and copy it yourself.', download: 'Download', hideSelection: 'Hide selection',
    working: 'Looking for personal data…', opening: 'Opening {name}…', page: 'Page {n} of {total}…',
    hidden: plural('1 piece of data hidden', '{n} pieces of data hidden'), areas: plural('1 area covered', '{n} areas covered'),
    nothing: 'Nothing was recognised. That does not mean there is nothing: read it before sharing it.', review: 'Blot does not recognise everything. Read the result before sharing it.',
    replaceWith: 'Replace with', labels: 'Labels', blocks: 'Blocks', also: 'Also hide', word: 'A name or a word', add: 'Hide', remove: 'Stop hiding {name}', absent: '“{name}” is not in the text.', absentPdf: '“{name}” is not in the text of the PDF. If you can see it, cover it by hand.',
    addArea: 'Add an area', fingers: 'With your finger', cover: 'Cover', scroll: 'Scroll', touchHint: 'Choose “Cover” and draw over what you want to hide.', drawHint: 'Draw over what you want to hide.',
    silent: plural('1 page has no text that can be searched. Check it yourself.', '{n} pages have no text that can be searched. Check them yourself.'),
    protected: '{name} is protected. Enter its password to open it.', wrong: 'That is not the password of {name}. Try again.', password: 'Password', open: 'Open', cancel: 'Cancel',
    saveFailed: 'The file could not be created. There may not be enough memory.', exampleFailed: 'The example could not be loaded. Check your connection and try again.', altered: 'Your browser’s tracking protection alters images. Allow this site to use canvas data and try again.',
    problems: {
      tooLarge: '{name} is too large. The limit is 25 MB for texts and documents, and 100 MB for images and PDFs.', long: 'The text is too long. The limit is one million characters.', binary: '{name} is not a text, an image or a PDF.',
      noText: '{name} has no text.', unreadable: '{name} could not be opened. It may be damaged.', picture: '{name} could not be opened. It may be damaged, or be a format that this browser does not know.',
      pictureSize: '{name} is too large. The limit is 40 megapixels.', pdf: '{name} could not be opened. It may be damaged.', pages: '{name} has too many pages. The limit is 100. Sheaf can split it.',
      start: 'The PDF reader could not be downloaded. Connect to the internet and try again.', slow: 'This text took too long to check. Try a shorter part.',
    },
    kinds: { person: 'Names', email: 'Emails', phone: 'Phones', id: 'ID numbers', iban: 'Bank accounts', card: 'Cards', address: 'Addresses', ip: 'IP addresses', secret: 'Passwords and keys', custom: 'Your words' },
    tags: { person: 'Person', email: 'Email', phone: 'Phone', id: 'ID', iban: 'Account', card: 'Card', address: 'Address', ip: 'IP', secret: 'Secret', custom: 'Private' },
  },
  review: { label: 'Clean text', kept: 'This will stay in sight. Click to hide it.', cut: 'Only the first part is shown. Copy or download it to see it all.' },
  sheets: {
    page: 'Page {n}', area: 'Area {n}: {kind}', remove: 'Uncover', failed: 'This page cannot be shown.',
    kinds: { person: 'name', email: 'email', phone: 'phone', id: 'ID number', iban: 'bank account', card: 'card', address: 'address', ip: 'IP address', secret: 'password or key', custom: 'your word', manual: 'covered by you' },
  },
  faqTitle: 'Questions',
  faq: [
    ['Is my text or file uploaded?', 'No. Everything is searched and covered inside your browser, and nothing is kept when you close the page.'],
    ['Does it find everything?', 'No, and no program does. It recognises data with a known shape, such as emails, phones, Spanish and French ID numbers, IBANs and cards, and names after words such as “Dear” or “Name:”. Other names and details are up to you: always read the result.'],
    ['Can what is under a black box be recovered?', 'No. Images are saved again with the box as part of the picture. In a PDF, each page becomes an image, so no text is left underneath. That is why the text of the new PDF cannot be selected.'],
    ['Why black boxes and not a blur?', 'Blurred or pixelated text can sometimes be worked out. A solid box keeps nothing of what was there.'],
    ['Is it useful before asking an AI assistant?', 'Yes. The same person or email always gets the same label, such as [Person 1], so the text still makes sense without the real data.'],
    ['Does it read the text in screenshots?', 'Not yet. In images and scanned pages, you choose what to cover.'],
  ],
};
export default en;
export type Dict = typeof en;
export type { Plural };

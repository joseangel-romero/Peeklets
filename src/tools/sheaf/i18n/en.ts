type Plural = [one: string, many: string];
const plural = (one: string, many: string): Plural => [one, many];

const en = {
  page: {
    title: 'Merge, split, reorder and rotate PDF pages, free and private | Sheaf',
    description: 'Join PDF files, move, rotate and remove their pages, or split them. It all happens in your browser: your documents are never uploaded.',
    h1: 'Organise your PDF pages',
    lead: 'Join, split, sort and rotate. Your documents never leave your device.',
  },
  app: {
    drop: 'Drop your PDF files here', dropHere: 'Drop them here', choose: 'Choose PDF files', add: 'Add PDF', example: 'Try an example', startOver: 'Start over',
    actions: 'Selected pages', left: 'Rotate left', right: 'Rotate right', back: 'Move back', forward: 'Move forward', remove: 'Delete', undo: 'Undo', redo: 'Redo', size: 'Size',
    selected: plural('1 page selected', '{n} pages selected'), all: 'Select all', none: 'Select none', count: plural('1 page', '{n} pages'), files: 'Files', selectFile: 'Select the pages of {name}',
    split: 'Split', onlySelected: 'Download only the selected ones', selectFirst: 'Select some pages to download only those.', every: 'A PDF every', everyPages: 'pages', zip: 'Download ZIP',
    download: 'Download PDF', opening: 'Opening {name}…', saving: 'Creating the PDF…', savingPart: 'Creating {n} of {total}…', empty: 'There are no pages left. Undo, or add another PDF.',
    protected: '{name} is protected. Enter its password to open it.', wrong: 'That is not the password of {name}. Try again.', password: 'Password', open: 'Open', skip: 'Leave it out',
    signed: '{name} has a digital signature. The new PDF will not be valid as a signed document: keep the original.',
    restricted: 'The author of {name} limited what can be changed. Check that you may do it.',
    keeps: 'The new PDF will keep the password.', loses: 'The new PDF will have no password, because it joins several files.',
    failed: 'The PDF could not be created. One of the files may be damaged, or there may not be enough memory.', exampleFailed: 'The example could not be loaded. Check your connection and try again.',
    problems: {
      notPdf: '{name} is not a PDF.', damaged: '{name} could not be opened. It may be damaged.', form: '{name} is a special form that only Adobe Reader can show.',
      start: 'The PDF reader could not be downloaded. Connect to the internet and try again.', tooLarge: '{name} does not fit. The limit is 300 MB in total.',
    },
  },
  pages: {
    label: 'Pages', page: 'Page {n}', from: 'page {n} of {name}', turned: 'rotated {n}°', failed: 'It cannot be shown', one: '1 page', many: '{n} pages',
    keys: 'Arrows move between pages. Space selects. Alt with left or right arrow moves the page. R rotates it. Delete removes it.',
  },
  faqTitle: 'Questions',
  faq: [
    ['Are my documents uploaded?', 'No. They are opened and saved inside your browser, and nothing is kept when you close the page. Once you have used it with a PDF, it keeps working without a connection.'],
    ['Does the quality change?', 'No. The pages are copied as they are: text can still be selected, and pictures are not compressed again. Bookmarks, links and forms are kept too.'],
    ['Can I use a PDF with a password?', 'Yes, if you know it. If all the pages come from that file, the new PDF keeps the same password. If you join it with others, the result has none.'],
    ['What happens to digital signatures?', 'A signature certifies a document exactly as it was signed. Any change, even rotating a page, makes it invalid, so keep the original.'],
    ['How do I move pages on a phone?', 'Hold a page until it comes loose, and drag it. You can also select it and use the arrows in the bar.'],
  ],
};
export default en;
export type Dict = typeof en;
export type { Plural };

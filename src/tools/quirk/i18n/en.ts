const en = {
  nav: { menu: 'Tools', create: 'Create', read: 'Read' },
  pages: {
    create: {
      title: 'Create a QR code that never expires, free and private | Quirk',
      description: 'Make QR codes for links, text, Wi-Fi and contacts, with your colours and logo. They never expire, go through nobody, and are made in your browser.',
      h1: 'Create a QR code',
      lead: 'It never expires, and what you write stays on your device.',
    },
    read: {
      title: 'Read a QR code from an image and see where it leads | Quirk',
      description: 'Drop a photo or screenshot with a QR code and see what it holds before you open anything. Free, and the image stays on your device.',
      h1: 'Read a QR code',
      lead: 'See where it leads before you open it. The image stays on your device.',
    },
  },
  create: {
    kind: 'Content', link: 'Link', text: 'Text', wifi: 'Wi-Fi', contact: 'Contact',
    linkLabel: 'Web address', textLabel: 'Text',
    wifiName: 'Network name', wifiPassword: 'Password', security: 'Security', open: 'None', hidden: 'Hidden network',
    first: 'First name', last: 'Last name', phone: 'Phone', email: 'Email', company: 'Company', website: 'Website',
    look: 'Appearance', dark: 'Code colour', light: 'Background colour', logo: 'Add a logo', changeLogo: 'Change logo', removeLogo: 'Remove logo', logoError: '{name} could not be opened as an image.',
    placeholder: 'Your code will appear here', code: 'QR code', example: 'Try an example', clear: 'Clear',
    checking: 'Checking that it can be read…',
    good: 'Checked: it reads correctly.',
    weak: 'It can be read, but some phones may struggle. Use more contrast between the colours, or a shorter text.',
    bad: 'This code cannot be read. The code must be darker than its background, with enough contrast. If it has a logo, try another one.',
    tooLong: 'This is too long for a QR code. Shorten it, or put it on a website and use the link.',
    wifiNote: 'Anyone who scans this code can see the password.',
    png: 'Download PNG', svg: 'Download SVG',
  },
  read: {
    drop: 'Drop or paste an image with a QR code', dropHere: 'Drop it here', choose: 'Choose image', another: 'Another image', example: 'Try an example', startOver: 'Start over',
    picture: 'Image with the codes that were found', reading: 'Looking for codes…',
    none: 'No QR code was found. Try a sharper photo, closer and with the whole code in it.',
    error: '{name} could not be opened as an image.', exampleFailed: 'The example could not be loaded. Check your connection and try again.',
    one: '1 code found', many: '{n} codes found',
    link: 'Link', text: 'Text', wifi: 'Wi-Fi', contact: 'Contact',
    leads: 'It leads to {host}', openLink: 'Open link', copy: 'Copy', copyPassword: 'Copy password', copied: 'Copied', copyFailed: 'The browser blocked access to the clipboard.', saveContact: 'Save contact',
    network: 'Network', password: 'Password', noPassword: 'No password', hidden: 'Hidden network',
    warnings: {
      disguised: 'Careful: the start of this address is a decoy. The real website is {host}.',
      lookalike: 'Careful: the name of this website uses special characters that can imitate another one.',
      short: 'This is a shortened link: it will take you to another address that cannot be seen here.',
      insecure: 'This website does not encrypt the connection. Do not enter personal data.',
    },
  },
  problems: {
    blocked: 'Your browser’s tracking protection alters images. Allow this site to use canvas data and try again.',
    offline: 'The code reader could not be downloaded. Connect to the internet and try again.',
    failed: 'The code could not be read. Try again.',
  },
  retry: 'Try again',
  faqTitle: 'Questions',
  faq: {
    create: [
      ['Do these codes expire?', 'No. The code holds your content itself, not the address of a service that forwards people to it. It will work for as long as the link or network it describes exists.'],
      ['Can I change where the code leads later?', 'No. That requires a service in the middle, which may charge, track scans or close down. To be able to change it, use an address of your own website and redirect it from there.'],
      ['Is what I write sent anywhere?', 'No. The code is made in your browser. Links, passwords and contacts are neither sent nor saved.'],
      ['PNG or SVG?', 'PNG works everywhere, including documents and messages. SVG stays sharp at any size, so it is the best choice for printing.'],
      ['Which size should I print it?', 'At least 2 cm wide to be read from close by, and about a tenth of the distance for posters: 30 cm to be read from 3 metres. Keep the empty margin around it, and try it with a phone before printing many copies.'],
    ],
    read: [
      ['Is my image uploaded?', 'No. It is read inside your browser and is neither sent nor saved.'],
      ['Is it safe to open the link?', 'Quirk shows the whole address and warns about some common tricks, but it cannot tell whether a website is honest. If you do not recognise the address, do not open it.'],
      ['Can I use the camera?', 'On a phone, choosing an image usually lets you take a photo. Quirk does not read live video.'],
      ['Does it read barcodes?', 'No, only QR codes, including the small Micro QR and rectangular ones.'],
    ],
  },
};
export default en;
export type Dict = typeof en;

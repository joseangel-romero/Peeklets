import type { Problem } from '../lib/parse';

const problems: Record<Problem, string> = {
  end: 'There is no JSON here, only spaces.',
  value: 'A value was expected here, but there is “{found}”.',
  extra: 'The JSON has already ended, but there is something else after it: “{found}”.',
  lines: 'There are several JSON values, one after another. If this is a log or a JSON Lines file, each line is a separate document: check them one by one, or put them in a list with [ ] and commas.',
  trailingComma: 'There is an extra comma before “{found}”. The last item does not have one.',
  extraComma: 'There is an extra comma, or a value is missing before it.',
  missingComma: 'A comma is missing before “{found}”.',
  missingColon: 'A colon is missing after the key “{found}”.',
  missingValue: 'The key “{found}” has no value.',
  key: 'The name of a key was expected here, in double quotes, but there is “{found}”.',
  singleQuotes: 'JSON only accepts double quotes ("), not single ones (\').',
  curlyQuotes: 'This is a typographic quote ({found}), as word processors write. JSON needs a straight one (").',
  unquotedKey: 'The key “{found}” needs double quotes: "{found}".',
  unquotedText: 'The text “{found}” needs double quotes.',
  comment: 'JSON does not accept comments. Remove it.',
  python: '“{found}” is written as in Python. In JSON it is {fix}.',
  notJson: '“{found}” does not exist in JSON. Use null, or a text in quotes.',
  openText: 'The text that starts here has no closing quote.',
  lineBreak: 'A text cannot contain a line break. Write \\n in its place.',
  control: 'A text cannot contain this invisible character ({found}). For a tab, write \\t.',
  escape: '“{found}” is not valid in a text. To write a backslash, use two: \\\\.',
  number: '“{found}” is not a valid number. It cannot start with zeros, + or a point. If it is a date or a code, put it in quotes.',
  mismatch: 'This “{found}” does not match the bracket opened on line {line}.',
  unclosed: 'The “{found}” opened on line {line} is never closed.',
  tooDeep: 'There are more than {found} levels, one inside another.',
};

const en = {
  nav: { menu: 'Tools', tidy: 'Tidy', compare: 'Compare' },
  pages: {
    tidy: {
      title: 'Format, check and convert JSON to CSV, free and private | Braces',
      description: 'Paste JSON to format it, explore it as a tree, find its errors explained in plain words or turn it into CSV. It never leaves your device.',
      h1: 'Tidy up your JSON',
      lead: 'Formats it, explains its errors and turns it into a table. It never leaves your device.',
    },
    compare: {
      title: 'Compare two JSON files regardless of key order | Braces',
      description: 'See what really changes between two JSON documents, whatever the order of their keys and their spaces. Free, and nothing leaves your device.',
      h1: 'Compare two JSON documents',
      lead: 'Only what really changes, whatever the order of the keys.',
    },
  },
  source: {
    label: 'JSON', first: 'Original', second: 'Changed', hint: 'Paste or drop your JSON here', open: 'Open file', clear: 'Clear', preview: 'The file is too large to edit here. This is the beginning.',
    tooLarge: '{name} is too large. The limit is 25 MB.', unreadable: '{name} could not be read as text.',
  },
  error: { place: 'Line {line}, column {column}', go: 'Go to the error', problems },
  tidy: {
    view: 'View', tree: 'Tree', formatted: 'Formatted', minified: 'Minified', csv: 'CSV',
    indent: 'Indent', spaces: '{n} spaces', tab: 'Tab', sort: 'Sort keys',
    list: 'List', whole: 'the whole document', separator: 'Separator', comma: 'Comma', semicolon: 'Semicolon',
    expand: 'Expand all', collapse: 'Collapse', items: '{n} items', item: '1 item', more: 'Show {n} more',
    partLines: 'Only the beginning is shown. Copying and downloading include everything.', partRows: '{n} rows and {m} columns. The first {shown} rows are shown.', rows: '{n} rows and {m} columns.',
    noList: 'There is no list here to turn into a table.', tooWide: 'This list has too many different columns for a table.',
    repeated: 'Repeated keys: {names}. Most programs only keep the last one.',
    rounded: 'There are numbers so long that many programs round them, such as {number}. Braces keeps them whole.',
    waiting: 'The result will appear here', copy: 'Copy', copied: 'Copied', copyFailed: 'The browser blocked access to the clipboard.', download: 'Download', example: 'Try an example',
  },
  compare: {
    waiting: 'Fill in both sides to see what changes.', errorFirst: 'The original has an error', errorSecond: 'The changed one has an error',
    same: 'They say the same.', sameHint: 'They may differ in spaces, key order or how a number is written.', one: '1 difference', many: '{n} differences',
    added: 'Added', removed: 'Removed', changed: 'Changed', root: 'the whole document', before: 'Before', after: 'After', more: 'Show {n} more', swap: 'Swap', example: 'Try an example', clear: 'Clear',
  },
  faqTitle: 'Questions',
  faq: {
    tidy: [
      ['Is my JSON sent anywhere?', 'No. It is processed in your browser, and is neither sent nor saved. Only your preferences are kept, such as the indent.'],
      ['Does it change my data?', 'No. Numbers and texts are kept exactly as they were written, even numbers with so many digits that other tools round them.'],
      ['Can it fix the errors for me?', 'No. It shows where the first one is and how to solve it, but the change is yours, so nothing is altered without you knowing.'],
      ['How is JSON turned into CSV?', 'Each item of the list is a row, and each value inside it a column, such as address.city. Lists inside an item stay in one cell, as JSON.'],
      ['Why do some CSV cells start with an apostrophe?', 'Spreadsheets run texts that start with =, +, - or @ as formulas, which can be dangerous. The apostrophe prevents it.'],
    ],
    compare: [
      ['What counts as a difference?', 'Values that change, and keys or items that appear or disappear. Spaces, the order of the keys and different ways of writing the same number or character do not count.'],
      ['Does the order of lists matter?', 'Yes, because in JSON it has a meaning. If an item is added in the middle, Braces recognises those that come after it.'],
      ['Is my JSON sent anywhere?', 'No. Both documents are compared in your browser, and are neither sent nor saved.'],
    ],
  },
};
export default en;
export type Dict = typeof en;

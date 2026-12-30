type Plural = [one: string, many: string];
const plural = (one: string, many: string): Plural => [one, many];

const en = {
  page: {
    title: 'Clean up a CSV file: duplicates, accents, dates and columns | Comb',
    description: 'Repair a CSV in your browser: repeated rows, broken accents, mixed dates, separators and columns. It never leaves your device.',
    h1: 'Clean up your CSV',
    lead: 'Finds what is wrong and you decide what to fix. It never leaves your device.',
  },
  app: {
    drop: 'Drop or paste your CSV here', dropHere: 'Drop it here', choose: 'Choose file', example: 'Try an example', close: 'Close', undo: 'Undo', redo: 'Redo',
    pasted: 'Pasted table', rows: plural('1 row', '{n} rows'), columns: plural('1 column', '{n} columns'),
    tooLarge: '{name} is too large. The limit is 25 MB.', binary: '{name} is not a text file.', excel: '{name} is an Excel file. Open it there and save it as CSV first.', noTable: 'There is no table here.',
    panel: 'Options', fixes: 'Fixes', columnsTab: 'Columns', file: 'File', table: 'Table', download: 'Download',
  },
  table: { line: 'Line', unnamed: 'Column {n}', wide: 'Only the first {n} columns are shown. The file will have them all.', long: 'Only the first {n} rows are shown. The file will have them all.', all: 'Show all', noRows: 'There are no rows left.' },
  fixes: {
    title: 'What Comb has found', clean: 'Nothing else to repair.', see: 'See', stop: 'Hide', remove: 'Remove', repair: 'Repair', cells: plural('1 cell', '{n} cells'), rows: plural('1 row', '{n} rows'), columns: plural('1 column', '{n} columns'),
    accents: 'Broken accents', accentsText: '{cells}, such as “{before}”, which should be “{after}”.',
    spaces: 'Extra spaces', spacesText: '{cells} with spaces at the start or the end.',
    empty: 'Empty rows', emptyText: '{rows} without any value.',
    blank: 'Empty columns', blankText: '{columns} without any value.',
    uneven: 'Uneven rows', unevenText: '{rows} with more or fewer cells than the rest. Check that their values are in the right column.',
    lost: 'Lost characters', lostText: '{cells} with characters that were lost when the file was saved, such as “{before}”. They cannot be recovered. If there are many, try another encoding in File.',
    quotes: 'Unclosed quotes', quotesText: 'A quote is never closed on line {lines}. It has been kept as text so that the rows after it are not lost.',
    single: 'There is only one column', singleText: 'If you expected more, choose another separator in File.',
    skipped: 'Title above the table', skippedText: 'Left out: {rows} before the names of the columns. You can change it in File.',
    repeated: 'Repeated rows', by: 'Equal in', whole: 'The whole row', repeatedText: '{rows} to remove. The first of each group stays.', noRepeated: 'None.',
    dates: 'Dates in “{column}”', datesText: '{cells} with dates, written in {shapes}.', shapes: plural('one way', '{n} ways'), others: '{cells} with something else, which stay as they are.',
    doubt: '{date} is', twoDigits: 'Years with two digits are taken as {from} to {to}.', order: 'Choose what {date} means first.', format: 'Write them as', unify: 'Unify', unified: 'They are already like this.',
    target: { ymd: 'year-month-day', dmy: 'day/month/year', mdy: 'month/day/year' },
  },
  columns: { hint: 'Untick what you do not need, and change the names or the order.', keep: 'Keep {name}', name: 'Name of column {n}', up: 'Move {name} back', down: 'Move {name} forward', all: 'Keep all', none: 'Keep none' },
  file: {
    opening: 'How it was read', openingHint: 'Changing this reads the file again, without the fixes. You can undo it.', encoding: 'Encoding', separator: 'Separator', names: 'Column names', noNames: 'It has none', row: 'Row {n}: {text}',
    saving: 'How it is saved', same: 'Same as the original', comma: 'Comma', semicolon: 'Semicolon', tab: 'Tab', bar: 'Vertical bar',
    mark: 'Show accents correctly in Excel', markHint: 'Adds a mark at the start. Untick it if another program shows odd characters in the first name.',
    protect: 'Neutralise formulas', protectHint: plural('1 cell starts like a formula and will get an apostrophe.', '{n} cells start like a formula and will get an apostrophe.'), protectNone: 'No cell starts like a formula.',
    encodings: { 'utf-8': 'UTF-8', 'windows-1252': 'Western European', 'windows-1250': 'Central European', 'windows-1251': 'Cyrillic', macintosh: 'Old Mac', 'utf-16le': 'UTF-16', 'utf-16be': 'UTF-16 (BE)' },
  },
  done: { rows: plural('1 row removed', '{n} rows removed'), cells: plural('1 cell repaired', '{n} cells repaired'), columns: plural('1 column removed', '{n} columns removed'), dates: plural('1 date changed', '{n} dates changed'), read: 'File read again' },
  faqTitle: 'Questions',
  faq: [
    ['Is my file sent anywhere?', 'No. It is opened, repaired and saved in your browser. It is not kept either: when you close the page, it is gone. Only your preferences for saving are remembered.'],
    ['Does it change anything on its own?', 'Your values, no. Each repair waits for your click, you can see the affected rows first, and everything can be undone. The original file is never touched. When saving, cells that a spreadsheet would run as a formula get an apostrophe, unless you turn it off.'],
    ['Why does it ask about some dates?', 'Because 03/04 is 3 April in some countries and March 4 in others, and a wrong guess would go unnoticed. If other dates in the column settle it, that answer comes selected.'],
    ['Why does Excel remove the zeros at the start of my codes?', 'Comb keeps them, but Excel turns 00123 into 123 when it opens a CSV with a double click. To avoid it, import the file from the Data tab and choose Text for that column.'],
    ['Can it open Excel files?', 'Not directly. In Excel, choose Save as and CSV UTF-8. You can also copy the cells and paste them here.'],
  ],
};
export default en;
export type Dict = typeof en;
export type { Plural };

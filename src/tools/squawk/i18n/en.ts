type Plural = [one: string, many: string];
const plural = (one: string, many: string): Plural => [one, many];

const en = {
  page: {
    title: 'Turn audio into text and subtitles, free and private | Squawk',
    description: 'Transcribe a recording in your browser, correct the text and save it as a document or subtitles. The audio is never uploaded.',
    h1: 'Turn audio into text',
    lead: 'Transcribe a recording and correct it. The audio never leaves your device.',
  },
  app: {
    drop: 'Drop a recording here', dropHere: 'Drop it here', choose: 'Choose audio', example: 'Try an example', opening: 'Opening {name}…',
    language: 'Language', detect: 'Detect it', start: 'Transcribe', again: 'Transcribe again', stop: 'Stop', close: 'Close', undo: 'Undo', redo: 'Redo', play: 'Play', pause: 'Pause', position: 'Position',
    first: 'The first time, a speech model of about {size} MB is downloaded and stored in this browser. A Wi-Fi connection is recommended.', stored: 'The speech model is already in this browser.', forget: 'Delete the model', forgotten: 'The model was deleted. It will be downloaded again when you need it.',
    mistakes: 'It makes mistakes, above all with names, noise and several voices at once. Check the text before using it.',
    downloading: 'Downloading the speech model… {n}%', starting: 'Preparing…', working: 'Transcribing… {n}%', left: plural('about 1 minute left', 'about {n} minutes left'), seconds: 'less than a minute left', heard: 'Language: {name}',
    export: 'Export', copy: 'Copy text', copied: 'Copied', copyFailed: 'The browser did not allow copying. Export it as text instead.', text: 'Text (.txt)', timed: 'Text with times (.txt)', srt: 'Subtitles (.srt)', vtt: 'Subtitles for the web (.vtt)',
    lines: plural('1 line', '{n} lines'), nothing: 'No speech was found in this recording. If there is some, choose its language and try again.', partial: 'Stopped. This is what was transcribed.', replace: 'Your corrections will be lost. Do it again to continue.',
    exampleFailed: 'The example could not be loaded. Check your connection and try again.',
    problems: {
      large: '{name} is too large. The limit is 300 MB.', long: '{name} is too long. The limit is one hour.', unreadable: '{name} could not be opened. This browser may not know its format. MP3 and WAV work in all of them.', silent: '{name} has no sound.',
      download: 'The speech model could not be downloaded. Connect to the internet and try again.', memory: 'This device does not have enough free memory. Close other tabs and try again.', failed: 'The recording could not be transcribed. Try again, or with a shorter one.',
    },
  },
  lines: { label: 'Transcription', line: 'Text at {time}', play: 'Play from {time}', keys: 'Enter splits a line. Backspace at the start joins it to the one before.' },
  faqTitle: 'Questions',
  faq: [
    ['Is my recording uploaded?', 'No. The speech model works inside your browser. What is downloaded is the model; your audio is never sent or saved.'],
    ['How long does it take?', 'On a recent computer, much less than the recording lasts. A modest phone may need as long as the recording, or more. Keep this page open and in sight until it finishes.'],
    ['How accurate is it?', 'With one clear voice, it makes few mistakes. It is worse with noise, music, strong accents, unusual names or several people speaking at once, and it does not say who speaks. In long silences it may write something that nobody said, so check the text.'],
    ['Why is there such a large download?', 'It is the model that recognises speech: Whisper, created by OpenAI and published as open source. It is stored in your browser, so it is downloaded once and then works without a connection. You can delete it at any time.'],
    ['Which files can I use?', 'Those your browser can play: MP3 and WAV in all of them, and usually M4A, OGG and FLAC. Phone voice notes tend to be M4A or OGG. The limit is one hour.'],
    ['May I transcribe any conversation?', 'That depends on the law where you live and on what the others agreed to. Ask before recording.'],
  ],
};
export default en;
export type Dict = typeof en;
export type { Plural };

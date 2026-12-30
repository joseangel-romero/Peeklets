const en = {
  page: {
    title: 'Find a time to meet across time zones, free and private | Hoot',
    description: 'Add the cities of a meeting, see their times side by side and find the working hours they share. Send a link or add it to your calendar. No account.',
    h1: 'Find a time to meet',
    lead: 'Add the city of each person and see which hours suit everyone.',
  },
  app: {
    add: 'Add a city or country', noCity: 'No city found. Try a larger one nearby.', full: 'You can compare up to {n} cities.', remove: 'Remove {city}',
    date: 'Date', start: 'Start', length: 'Length', minutes: '{n} min', hours: '{n} h', work: 'Working hours', workFrom: 'Working hours, from', workTo: 'Working hours, to',
    title: 'Meeting name', optional: 'Optional', meeting: 'Meeting',
    empty: 'Add at least two cities to compare their times.',
    states: { work: 'Working hours', awake: 'Outside working hours', weekend: 'Day off', night: 'Night' },
    good: 'It suits everyone: it is within working hours in every city.',
    awake: 'Outside working hours in {cities}.', weekend: 'Day off in {cities}.', night: 'It is night in {cities}.',
    shared: 'Everyone is at work', none: 'No working hours are shared on this day.', best: 'Choose the most reasonable time', isBest: 'This is the most reasonable time.',
    yours: 'In your time zone: {time}.', change: 'Clocks change on this day in {cities}.',
    example: 'Try an example', clear: 'Clear', calendar: 'Download for calendar', link: 'Copy link', copied: 'Link copied', copyFailed: 'The browser blocked access to the clipboard. Copy the link from the address bar.',
    badLink: 'This link is incomplete or damaged. Ask for it again, or start here.',
    drag: 'Click or drag on the hours to choose another time.',
  },
  faqTitle: 'Questions',
  faq: [
    ['Does it take clock changes into account?', 'Yes. The times are calculated for the date you choose, so they are right even in the weeks when some countries have changed their clocks and others have not.'],
    ['What does the link contain?', 'The cities, date, time and name of the meeting. They sit after the # sign, a part of the address that browsers do not send to the server. Anyone who receives the link can read them.'],
    ['How do I add it to my calendar?', 'Download the calendar file and open it with Google Calendar, Outlook, Apple Calendar or any other. Each person will see the event in their own time zone.'],
    ['My city is not in the list. What do I do?', 'Search for your country, or for a larger city that has the same time.'],
    ['Does it know about public holidays?', 'No. It takes weekends into account, including those of the countries that rest on Friday and Saturday, but not public holidays.'],
  ],
};
export default en;
export type Dict = typeof en;

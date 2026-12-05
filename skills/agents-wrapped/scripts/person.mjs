// What makes this person different from the next one. Nothing here is random: the same year always gives the
// same answer, and every sentence is a fact from their own numbers.

const total = (o) => Object.values(o).reduce((a, b) => a + b, 0), num = (n) => Math.round(n).toLocaleString('en');
const times = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`, pct = (x) => `${Math.round(x * 100)}%`;
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const TIME = [
  ['Midnight', (h) => h >= 22 || h < 5, 'moon'], ['Early', (h) => h >= 5 && h < 10, 'sunrise'],
  ['Daylight', (h) => h >= 10 && h < 17, 'sun'], ['Evening', (h) => h >= 17 && h < 22, 'sunset'],
];
export const ROLE = {
  design: ['Director', 'eye', 'You see it in your head first, then you keep going until the screen matches.'],
  fix: ['Detective', 'lens', 'Something is broken, and you would like to know why. So you find out.'],
  build: ['Builder', 'blocks', 'You arrive with an idea and leave with a thing that works.'],
  write: ['Storyteller', 'book', 'You use it to find the right words, then you make them yours.'],
  explore: ['Explorer', 'peaks', 'You ask the next question before the first answer has cooled down.'],
  ship: ['Captain', 'boat', 'You like things finished, live and out in the world.'],
  plan: ['Strategist', 'rook', 'You think three moves ahead, then you start.'],
};
const SIDE = { design: 'an eye for detail', fix: 'a nose for trouble', build: 'a builder’s hands', write: 'a way with words', explore: 'a lot of questions', ship: 'a habit of finishing', plan: 'a plan in your pocket' };

/** Days between visits, weekdays, and how the year grew. */
function shape(s, from) {
  const week = Array(7).fill(0); let last = -1, gap = { days: 0, back: -1 };
  s.daily.forEach((n, i) => { if (!n) return; week[(from.getDay() + i) % 7] += n; if (last >= 0 && i - last - 1 > gap.days) gap = { days: i - last - 1, back: i }; last = i; });
  const third = Math.floor(s.days / 3), sum = (a, b) => s.daily.slice(a, b).reduce((x, y) => x + y, 0) / third;
  return { week, gap, start: sum(0, third), end: sum(s.days - third, s.days) };
}

/**
 * Everything that could be special about someone, each with a score. 1 means "more than most people would do".
 * Only the strongest get a chapter, so two people rarely see the same ones.
 */
function quirks(s, w) {
  const n = s.prompts || 1, say = Object.fromEntries(s.phrases), part = (a, b) => s.clock.slice(a, b).reduce((x, y) => x + y, 0), avg = s.words / n, q = s.questions / n, best = w.week.indexOf(Math.max(...w.week));
  const weekend = (w.week[0] + w.week[6]) / n, manners = (say.please || 0) + (say['thank you'] || 0), grew = w.start > 0.5 ? w.end / w.start : 0, all = [
    ['night', part(0, 5) / n / 0.13, 'moon', 'While everyone was asleep, you sent', times(part(0, 5), 'message'), `between midnight and 5 am. That is ${pct(part(0, 5) / n)} of everything you said.`],
    ['dawn', part(5, 9) / n / 0.16, 'sunrise', 'Before most people had breakfast, you sent', times(part(5, 9), 'message'), 'between 5 and 9 in the morning. The quiet hours are yours.'],
    ['pictures', s.images / n / 0.22, 'camera', 'You would rather show than tell', times(s.images, 'picture'), `That is ${s.images / n >= 1 ? 'more than one for every message' : `about ${times(Math.max(1, Math.round((s.images / n) * 10)), 'picture')} for every ten messages`}. Pointing at the problem works.`],
    ['curious', q / 0.36, 'question', 'You asked', times(s.questions, 'question'), `${pct(q)} of your messages wanted an answer, not an action.`],
    ['orders', q > 0 ? 0.13 / q : 0, 'bolt', 'You don’t ask. You tell.', pct(1 - q), 'of your messages were not questions. You know what you want.'],
    ['long', avg / 55, 'feather', 'You explain things properly', times(avg, 'word'), 'in a normal message. Most people would call that a letter.'],
    ['short', avg ? 9 / avg : 0, 'bolt', 'You keep it short', times(avg, 'word'), 'in a normal message. It had to work out the rest.'],
    ['manners', manners / n / 0.26, 'heart', 'You never forgot your manners', times(manners, 'time'), 'you said please or thank you. Nobody was checking.'],
    ['weekend', weekend / 0.36, 'sun', 'Weekends were for building', pct(weekend), 'of your messages were sent on a Saturday or a Sunday.'],
    ['workdays', weekend > 0 ? 0.07 / weekend : n > 400 ? 1.4 : 0, 'calendar', 'Your weekends are your own', pct(1 - weekend), 'of your messages were sent from Monday to Friday. Good for you.'],
    ['weekday', w.week[best] / n / 0.24, 'calendar', 'If it happened, it was probably a', WEEK[best], `${times(w.week[best], 'message')} went out on that day of the week, more than on any other.`],
    ['comeback', w.gap.days / 21, 'bridge', 'You disappeared for', times(w.gap.days, 'day'), { day: w.gap.back, text: `Then, on {day}, you came back with ${times(s.daily[w.gap.back] || 0, 'message')} as if nothing had happened.` }],
    ['growth', grew / 3, 'stairs', 'You picked up speed', `${num(grew)} times`, 'as many messages a day at the end as at the start. Something clicked.'],
    ['stubborn', (say['not working'] || 0) / n / 0.045, 'hammer', 'It did not always work', times(say['not working'] || 0, 'time'), 'you said so. And then you kept going.'],
    ['projects', s.projects.count / 12, 'blocks', 'You worked all over the place', times(s.projects.count, 'folder'), `had an agent in them this year. One of them got ${pct(s.projects.share)} of your messages.`],
  ];
  // Two that say almost the same thing shouldn't both appear.
  const kin = { night: 'hours', dawn: 'hours', curious: 'asks', orders: 'asks', long: 'size', short: 'size', weekend: 'week', workdays: 'week', weekday: 'week', comeback: 'arc', growth: 'arc' }, used = new Set();
  return all.filter((x) => x[1] >= 1 && Number.isFinite(x[1])).sort((a, b) => b[1] - a[1]).filter(([id]) => { const k = kin[id] || id; return !used.has(k) && used.add(k); }).map(([id, score, picture, lead, big, tail]) => ({ id, score: +score.toFixed(2), picture, lead, big, ...(typeof tail === 'string' ? { tail } : { tail: tail.text, day: tail.day }) }));
}

/** What the two of them are to each other. */
function bond(s, w) {
  const n = s.prompts || 1, say = Object.fromEntries(s.phrases), a = s.active / s.days, push = ((say['not working'] || 0) + (say['try again'] || 0) + (say.why || 0) + (say.wait || 0) + (say['are you sure'] || 0)) / n, kind = ((say.please || 0) + (say['thank you'] || 0) + (say.perfect || 0)) / n, many = s.agents.filter((x) => x.prompts / n > 0.04).length, per = n / Math.max(1, s.active);
  // Scores are squeezed above 1, so one extreme number can't win against everything else.
  const fair = (x) => (x > 1 ? 1 + Math.log2(x) * 0.35 : x);
  return [
    ['Housemates', a / 0.62, 0.62, `You were together on ${num(s.active)} of ${num(s.round)} days. At this point it should help with the rent.`],
    ['Pen pals', w.gap.days / 34, 0.06, `Once there were ${times(w.gap.days, 'day')} of silence. And then, one day, you wrote again.`],
    ['Sparring partners', push / 0.26, 0.3, 'You push back, it tries again, and the work gets better every round.'],
    ['Party hosts', many / 3.4, 0.2, `You kept ${times(many, 'agent')} busy and made sure everyone got a turn.`],
    ['Good neighbours', kind / 0.5, 0.4, 'Friendly, reliable, and always polite over the fence.'],
    ['Partners in crime', per / 75, 0.5, `When you show up, you mean it. A normal day had ${times(per, 'message')}.`],
    ['Weekend friends', (w.week[0] + w.week[6]) / n / 0.42, 0.14, 'Monday to Friday belongs to other people. The fun starts on Saturday.'],
    ['Good colleagues', 0.92, 0.34, `${times(s.active, 'day')} of getting things done, without any drama.`],
  ].sort((x, y) => fair(y[1]) - fair(x[1])).map(([name, , close, line]) => ({ name, close, line }))[0];
}

function personality(s) {
  const all = total(s.clock) || 1, span = [7, 5, 7, 5]; // compared with how long each part of the day lasts
  const share = TIME.map(([, f], i) => s.clock.reduce((n, v, h) => n + (f(h) ? v : 0), 0) / all / span[i]), [when, , sky] = TIME[share.indexOf(Math.max(...share))];
  // "build" words are common in any request, so it needs a clear lead over the more telling kinds.
  const score = Object.entries(s.kinds).map(([k, v]) => [k, v * (k === 'build' ? 0.6 : 1)]).sort((a, b) => b[1] - a[1]), kind = score[0]?.[0] || 'build', [role, picture, line] = ROLE[kind];
  const second = score[1] && score[1][1] > score[0][1] * 0.45 ? SIDE[score[1][0]] : null;
  return { name: `The ${when} ${role}`, when, sky, role, picture, line, kind, second };
}

export function person(s, from) {
  const w = shape(s, from), persona = personality(s), q = quirks(s, w);
  // Colours follow who you are: your role, your hours and what stands out most.
  const colours = (Object.keys(ROLE).indexOf(persona.kind) * 3 + TIME.findIndex((t) => t[0] === persona.when) * 5 + (q[0] ? q[0].id.length : 0)) % 30;
  // The same fact should never be told twice.
  const pair = bond(s, w), told = { 'Pen pals': 'comeback', 'Weekend friends': 'weekend', 'Good neighbours': 'manners', 'Sparring partners': 'stubborn' }[pair.name];
  // These facts have their own chapters (Things went wrong, the phrase you said most, Juggler), so they are never also picked as a quirk.
  return { persona, quirks: q.filter((x) => x.id !== told && !['stubborn', 'manners', 'projects'].includes(x.id)).slice(0, 2), bond: pair, colours };
}

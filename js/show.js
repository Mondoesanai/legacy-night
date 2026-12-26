// THE RUN OF PLAY. Every entry is one press of NEXT. Edit words here; nothing else needs to change.
export const PEOPLE = [
  { id: 'dad', name: 'Mondoe Sr.' }, { id: 'mom', name: 'Leelee' }, { id: 'jr', name: 'Mondoe Jr.' },
  { id: 'zoay', name: 'Zoay' }, { id: 'sanai', name: 'Sanai' }, { id: 'zion', name: 'Zion' },
  { id: 'chayil', name: 'Chayil' }, { id: 'shiloh', name: 'Shiloh' }, { id: 'zayden', name: 'Zayden' },
  { id: 'josiah', name: 'Josiah' }, { id: 'kairo', name: 'Kairo' }, { id: 'honor', name: 'Honor' }, { id: 'leeani', name: 'Leeani' },
];
// t is the small line on the section card, word is the big one
export const ACTS = {
  1: { t: 'Fun, Connection &', word: 'TEAMWORK', c: 'red' }, 2: { t: 'Celebrating Our', word: 'LEGACY', c: 'sun' }, 3: { t: 'Building Our', word: 'FUTURE', c: 'cobalt' },
  4: { t: 'Celebrating Our', word: 'LEADERS', c: 'green' }, 5: { t: 'Legacy Day', word: 'CLOSING', c: 'bone' },
};
export const actName = a => `${ACTS[a].t} ${ACTS[a].word[0]}${ACTS[a].word.slice(1).toLowerCase()}`;
export const VALUES = [
  { l: 'D', t: 'Do Hard Things', c: 'red' }, { l: 'A', t: 'Advance', c: 'sun' }, { l: 'V', t: 'Victors, Not Victims', c: 'green' },
  { l: 'I', t: '“I Am” Lives Inside', c: 'cobalt' }, { l: 'S', t: 'Simplify', c: 'pink' },
];
export const PILLARS = [
  { id: 'faith', t: 'Faith', c: 'cobalt' }, { id: 'family', t: 'Family', c: 'red' }, { id: 'fitness', t: 'Fitness', c: 'green' }, { id: 'finance', t: 'Finance', c: 'sun' },
];
const M = 60;
// at = planned clock time, len = planned minutes, prep = what the operator gets ready
export const CUES = [
  { id: 'arrival', act: 1, at: '10:00', len: 60, name: 'Countdown', lead: 'Dad and Mommy', scene: 'countdown', music: 'arrival', until: '2026-12-26T11:00:00-07:00', prep: 'Go over the agenda. Test sound. Cups, bows, candy canes and string out. Awards hidden.' },
  { id: 'trailer', act: 1, at: '11:00', len: 1.3, name: 'Opening trailer', lead: 'Production', scene: 'video', video: 'trailer', autoNext: true, prep: 'Lights down. Everyone seated.' },
  { id: 'welcome', act: 1, at: '11:01', len: 2, name: 'Setting the Frame', lead: 'Dad', scene: 'title', music: 'bed_speak', prep: 'Dad walks up as the title lands. Frame and mindset for the day.' },
  { id: 'olympics', act: 1, at: '11:03', len: 7, name: 'Official Kickoff', lead: 'Shiloh Shalom', scene: 'olympics', music: 'games_a', musicVol: .5, card: true, prep: 'Pair up partners. Type team names on the remote.' },
  { id: 'cups', act: 1, at: '11:10', len: 15, name: 'Partner Cup Stacking', lead: 'Shiloh', scene: 'game', no: 1, title: ['PARTNER', 'CUP STACK'], by: 'with Shiloh', c: 'red', rules: ['Two partners. One stack of red cups.', 'Build the tower. Take it back down.', 'Fastest team wins the round.'], timer: M, music: 'games_a', prep: 'Red plastic cups.' },
  { id: 'bows', act: 1, at: '11:25', len: 10, name: 'Christmas Bow Throw', lead: 'Honor, with Dad helping', scene: 'game', no: 2, title: ['BOW', 'THROW'], by: 'with Honor', c: 'green', rules: ['One partner throws. One partner is the target.', 'Every bow that sticks is a point.', 'Swap and go again.'], timer: M, music: 'games_b', prep: 'Christmas gift bows.' },
  { id: 'canes', act: 1, at: '11:35', len: 9, name: 'Candy Cane on a String', lead: 'Leeani, with Mommy helping', scene: 'game', no: 3, title: ['CANDY CANE', 'ON A STRING'], by: 'with Leeani', c: 'pink', rules: ['Candy cane on a string. No hands.', 'Hook as many as you can.', 'Most canes when time runs out wins.'], timer: M, music: 'games_a', prep: 'Candy canes and string.' },
  { id: 'winners', act: 1, at: '11:44', len: 1, name: 'Game winners', lead: 'Shiloh', scene: 'winners', music: 'celebrate', prep: 'Check the scores on the remote BEFORE you tap. Not keeping score? Hold the next line in the list to skip this.' },
  { id: 'comedy', act: 1, at: '11:45', len: 5, name: 'Comedy: Zayden', lead: 'Zayden', scene: 'comedy', who: 'zayden', sting: 'intro_5', prep: 'Sound buttons on the remote: use them on the punchlines. “End comedy now” cuts straight to the next part.' },
  { id: 'blindfold', act: 1, at: '11:50', len: 15, name: 'Blindfold Challenge', lead: 'Zion', scene: 'game', no: 0, title: ['BLINDFOLD', 'CHALLENGE'], by: 'with Zion', c: 'ink', rules: ['One partner can’t see. One partner can only talk.', 'Listen. Trust. Move.', 'Then switch.'], timer: 3 * M, music: 'blindfold', prep: 'Blindfolds. Clear path, nothing to trip on.' },
  { id: 'debrief', act: 1, at: '12:05', len: 5, name: 'Blindfold talk-back', lead: 'Zion', scene: 'prompts', title: 'WHAT DID WE LEARN?', sub: '', prompts: ['What made it easy to trust?', 'What made it hard to hear?', 'Where does this happen at home?'], music: 'focus', prep: 'Short and honest.' },
  { id: 'lunch', act: 1, at: '12:10', len: 35, name: 'Lunch', lead: 'Mommy, with Honor and Leeani helping', scene: 'wall', title: 'LUNCH', sub: 'Christmas leftovers', timer: 35 * M, auto: true, music: 'lunch', prep: 'Christmas leftovers. Honor and Leeani help Mommy.' },
  { id: 'dance', act: 1, at: '12:45', len: 5, name: 'Line Dancing', lead: 'Kairo', scene: 'move', who: 'kairo', title: 'LINE DANCE', words: ['RIGHT', 'RIGHT', 'LEFT', 'LEFT', 'BACK IT UP', 'TURN', 'CLAP', 'AGAIN'], beat: 104, c: 'pink', timer: 5 * M, auto: true, music: 'linedance', prep: 'Clear the floor. Zoay is next.' },
  { id: 'zoay', act: 1, at: '12:50', len: 10, name: 'Zoay speaks', lead: 'Zoay Davis', scene: 'speaker', who: 'zoay', first: 'ZOAY', last: 'DAVIS', topic: 'The Power of Vision', c: 'cobalt', sting: 'intro_1', music: 'bed_speak', prep: 'The Power of Vision and opening prayer.' },
  { id: 'onefamily', act: 1, at: '1:00', len: 10, name: 'One Family Challenge', lead: 'Sanai', scene: 'move', who: 'sanai', title: 'ONE FAMILY CHALLENGE', words: ['ONE FAMILY', 'ONE VISION', 'ONE LEGACY'], c: 'green', timer: 10 * M, music: 'games_b', prep: 'Sanai explains it and runs it. START on the remote begins the 10-minute clock. Lights down at the end: the film is next.' },

  { id: 'film', act: 2, at: '1:10', len: 8.5, name: 'The 2026 Film', lead: 'Dad', scene: 'video', video: 'film', card: true, guard: true, prep: 'Lights off. Phones down. TV volume up.' },
  { id: 'victories', act: 2, at: '1:19', len: 6, name: 'Celebrating the Victories', lead: 'Dad', scene: 'picker', title: 'CELEBRATE THE VICTORIES', q: 'What are you proud of accomplishing in 2026?', c: 'red', music: 'victories', prep: 'Tap SPIN on the remote to pick who shares.' },
  { id: 'reflect', act: 2, at: '1:25', len: 15, name: 'Reflecting on 2026', lead: 'Dad', scene: 'prompts', title: 'REFLECT ON 2026', sub: 'Dad leads. Everybody shares.', prompts: ['What was your favorite memory this year?', 'What was something difficult you overcame?', 'What did 2026 teach you?'], music: 'focus', prep: 'Let people talk. The questions rotate by themselves.' },
  { id: 'mom', act: 2, at: '1:40', len: 10, name: 'A Word from Mommy', lead: 'Leelee Davis', scene: 'speaker', who: 'mom', first: 'LEELEE', last: 'DAVIS', topic: 'A Word From Mommy', c: 'pink', sting: 'intro_2', music: 'bed_warm', prep: 'Mom ready. Tissues close.' },
  { id: 'lisa', act: 2, at: '1:50', len: 10, name: 'A Word from Lisa', lead: 'Lisa Harold', scene: 'speaker', who: 'lisa', first: 'LISA', last: 'HAROLD', topic: 'A Word From Lisa', c: 'green', sting: 'intro_3', music: 'bed_warm', prep: 'Lisa ready.' },
  { id: 'jr', act: 2, at: '2:00', len: 10, name: 'Mondoe Jr. speaks', lead: 'Mondoe Davis Jr.', scene: 'speaker', who: 'jr', first: 'MONDOE', last: 'DAVIS JR.', topic: 'Communication & Teamwork', c: 'cobalt', sting: 'intro_4', music: 'bed_speak', prep: 'That is you. Hand someone the remote, or keep it in your pocket.' },
  { id: 'jr2', act: 2, at: '2:05', len: 0, name: 'Your three points', lead: 'Mondoe Davis Jr.', scene: 'points', points: ['Communicate more effectively', 'Strengthen our relationships', 'Move as one team'], music: 'bed_speak', prep: 'Optional support screen while you talk.' },
  { id: 'stretch', act: 2, at: '2:10', len: 5, name: 'Stretching break', lead: 'Chayil', scene: 'move', who: 'chayil', title: 'STRETCH', words: ['REACH UP', 'TOUCH TOES', 'ROLL IT OUT', 'TWIST', 'SHAKE IT', 'BREATHE'], c: 'sun', timer: 5 * M, auto: true, music: 'stretch', prep: 'Chayil up front.' },

  { id: 'swot_s', act: 3, at: '2:15', len: 7, name: 'SWOT: Strengths', lead: 'Dad', scene: 'swot', q: 's', music: 'focus', card: true, prep: 'Type answers on the remote. They land on the TV live.' },
  { id: 'swot_w', act: 3, at: '2:22', len: 7, name: 'SWOT: Weaknesses', lead: 'Dad', scene: 'swot', q: 'w', music: 'focus', prep: 'Everyone gets a voice.' },
  { id: 'swot_o', act: 3, at: '2:29', len: 7, name: 'SWOT: Opportunities', lead: 'Dad', scene: 'swot', q: 'o', music: 'focus', prep: '' },
  { id: 'swot_t', act: 3, at: '2:36', len: 6, name: 'SWOT: Threats', lead: 'Dad', scene: 'swot', q: 't', music: 'focus', prep: '' },
  { id: 'swot_all', act: 3, at: '2:42', len: 3, name: 'SWOT: The full picture', lead: 'Dad', scene: 'swot', q: 'all', music: 'focus', prep: 'Take a photo of this screen. Zion, Honor and Leeani set out the vision board supplies.' },
  { id: 'vb_intro', act: 3, at: '2:45', len: 10, name: 'Casting Vision', lead: 'Shiloh Shalom', scene: 'vision', music: 'focus', prep: 'Vision Board Party. Shiloh runs this whole part. Zion, Honor and Leeani help.' },
  { id: 'vb_pillars', act: 3, at: '2:55', len: 5, name: 'The Four Pillars', lead: 'Shiloh Shalom', scene: 'pillars', music: 'focus', prep: 'Shiloh introduces Faith, Family, Fitness and Finance.' },
  { id: 'vb_think', act: 3, at: '3:00', len: 5, name: 'Personal Reflection', lead: 'Shiloh Shalom', scene: 'prompts', title: 'SEE IT FIRST', sub: 'Quiet. Write it down.', prompts: ['Faith: Who is God calling you to become?', 'Family: How will you show up at home?', 'Fitness: What will your body be able to do?', 'Finance: What will you build, save and give?'], timer: 5 * M, auto: true, music: 'visionboard', prep: 'Notebooks and pens.' },
  { id: 'vb_make', act: 3, at: '3:05', len: 45, name: 'Vision Board Creation', lead: 'Shiloh Shalom', scene: 'make', timer: 45 * M, auto: true, music: 'visionboard', prep: 'Let the room work. Nothing to press for 45 minutes.' },
  { id: 'vb_share', act: 3, at: '3:50', len: 20, name: 'Vision Board Presentations', lead: 'Shiloh Shalom', scene: 'picker', title: 'SHOW US THE VISION', q: 'What’s on your board, and why?', c: 'pink', music: 'victories', prep: 'SPIN picks who shares.' },
  { id: 'vb_clean', act: 3, at: '4:10', len: 5, name: 'Cleanup', lead: 'Everyone', scene: 'move', title: 'CLEANUP', words: ['GRAB IT', 'STACK IT', 'TRASH IT', 'BEAT THE CLOCK'], c: 'green', timer: 5 * M, auto: true, music: 'games_b', prep: 'Trash bags.' },
  { id: 'cafe', act: 3, at: '4:15', len: 20, name: 'Legacy Café', lead: 'Josiah', scene: 'wall', title: 'LEGACY CAFÉ', sub: 'Dessert · Hot chocolate · Tea · Coffee', timer: 20 * M, auto: true, music: 'lunch', prep: 'Josiah runs desserts and drinks.' },
  { id: 'mentor', act: 3, at: '4:35', len: 10, name: 'Sibling Mentorship', lead: 'Sanai, Mondoe Jr. and Zion', scene: 'prompts', title: 'OLDER TO YOUNGER', sub: 'With Sanai, Mondoe Jr. and Zion', prompts: ['What is something you want to accomplish next year?', 'What was something difficult you overcame?', 'How can I help you?'], timer: 10 * M, auto: true, music: 'focus', prep: 'Split the younger ones between the three of you. Help them get their goals ready.' },
  { id: 'smart', act: 3, at: '4:45', len: 35, name: 'SMART Goal Presentations', lead: 'Dad', scene: 'picker', title: '2027 GOALS', q: 'One goal each: Faith. Family. Fitness. Finance.', smart: true, c: 'green', timer: 2 * M, music: 'focus', prep: 'SPIN picks who is up and starts their two minutes. Younger ones bring their mentor.' },

  ...[['nov', 'NOVEMBER', 'Leader of the Month', 'cobalt'], ['dec', 'DECEMBER', 'Leader of the Month', 'green'], ['year', '2026', 'Leader of the Year', 'red']].flatMap(([k, a, b, c], i) => [
    { id: 'aw_' + k, act: 4, at: ['5:20', '5:25', '5:30'][i], len: 2, name: `Award: ${k === 'year' ? 'Leader of the Year' : a[0] + a.slice(1).toLowerCase() + ' Leader'}`, lead: 'Dad and Mommy', scene: 'award', award: k, top: a, bottom: b, c, card: i === 0, music: 'awards_tension', prep: 'Pick the winner on the remote now. It stays hidden on the TV.' },
    { id: 'aw_' + k + '_r', act: 4, at: ['5:22', '5:27', '5:32'][i], len: 3, name: 'REVEAL the winner', lead: 'Dad and Mommy', scene: 'reveal', award: k, top: a, bottom: b, c, sting: 'reveal', music: 'victories', prep: 'Hand over the award. Photo. Let them talk.' },
  ]),

  { id: 'photo', act: 5, at: '5:35', len: 5, name: 'Official Family Picture', lead: 'Sanai', scene: 'photo', music: 'victories', card: true, prep: 'Phone on a stand. START on the remote runs a 10-second countdown.' },
  { id: 'values', act: 5, at: '5:40', len: 2, name: 'Declarations: DAVIS', lead: 'Zoay', scene: 'values', music: 'charge', prep: 'Say each value together.' },
  { id: 'declare', act: 5, at: '5:42', len: 2, name: 'Declarations: say it loud', lead: 'Zoay', scene: 'declare', music: 'charge', prep: 'Zoay says it. Everybody says it back. Loud.' },
  { id: 'built', act: 5, at: '5:44', len: 1, name: 'What we built today', lead: 'Everyone', scene: 'monument', music: 'closing', prep: 'Everything the family sent in today flies together into 2027. Let it play, about 20 seconds.' },
  { id: 'charge', act: 5, at: '5:45', len: 10, name: 'Sharing My Heart', lead: 'Dad', scene: 'charge', music: 'bed_warm', prep: 'Lights low. Dad has the floor.' },
  { id: 'prayer', act: 5, at: '5:55', len: 5, name: 'Closing prayer', lead: 'Dad', scene: 'prayer', music: 'bed_warm', prep: 'Everybody in. Hands together.' },
  { id: 'closing', act: 5, at: '6:00', len: 0, name: 'Closing', lead: '', scene: 'monument', music: 'closing', prep: 'You did it.' },
];
export const SWOT = { s: ['STRENGTHS', 'What are we doing well?', 'green'], w: ['WEAKNESSES', 'Where do we need to improve?', 'red'], o: ['OPPORTUNITIES', 'What can we pursue together?', 'cobalt'], t: ['THREATS', 'What could keep us from who God called us to be?', 'pink'] };
export const freshData = () => ({ winners: { nov: '', dec: '', year: '' }, teams: [1, 2, 3, 4, 5].map(n => ({ name: 'Team ' + n, score: 0 })), swot: { s: [], w: [], o: [], t: [] }, goals: { faith: '', family: '', fitness: '', finance: '' }, picks: {}, person: {}, lisaTopic: '', blocks: [], phones: false });
export const fmt = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const plan = at => { let [h, m] = at.split(':').map(Number); if (h < 9) h += 12; return h * 60 + m; };

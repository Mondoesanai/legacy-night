// THE RUN OF PLAY. Every entry is one press of NEXT. Edit words here; nothing else needs to change.
export const PEOPLE = [
  { id: 'dad', name: 'Mondoe Sr.' }, { id: 'mom', name: 'Leelee' }, { id: 'jr', name: 'Mondoe Jr.' },
  { id: 'zoay', name: 'Zoay' }, { id: 'sanai', name: 'Sanai' }, { id: 'zion', name: 'Zion' },
  { id: 'chayil', name: 'Chayil' }, { id: 'shiloh', name: 'Shiloh' }, { id: 'zayden', name: 'Zayden' },
  { id: 'josiah', name: 'Josiah' }, { id: 'kairo', name: 'Kairo' }, { id: 'honor', name: 'Honor' }, { id: 'leeani', name: 'Leeani' },
];
export const ACTS = {
  1: { word: 'CONNECTION', n: 'ONE', c: 'red' }, 2: { word: 'CELEBRATION', n: 'TWO', c: 'sun' }, 3: { word: 'ALIGNMENT', n: 'THREE', c: 'cobalt' },
  4: { word: 'VISION', n: 'FOUR', c: 'pink' }, 5: { word: 'COMMITMENT', n: 'FIVE', c: 'green' }, 6: { word: 'LEGACY', n: 'SIX', c: 'bone' },
};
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
  { id: 'arrival', act: 1, at: '9:30', len: 30, name: 'Countdown', lead: 'Production', scene: 'countdown', music: 'arrival', until: [10, 0], prep: 'Test sound. Cups, bows, candy canes and string out. Awards hidden. Zoay knows they speak at 11.' },
  { id: 'trailer', act: 1, at: '10:00', len: 1.3, name: 'Opening trailer', lead: 'Production', scene: 'video', video: 'trailer', autoNext: true, prep: 'Lights down. Everyone seated.' },
  { id: 'welcome', act: 1, at: '10:01', len: 4, name: 'Welcome', lead: 'Mondoe Sr.', scene: 'title', music: 'bed_speak', prep: 'Dad walks up as the title lands.' },
  { id: 'olympics', act: 1, at: '10:05', len: 5, name: 'Christmas Olympics', lead: 'Shiloh', scene: 'olympics', music: 'games_a', musicVol: .5, card: true, prep: 'Pair up partners. Type team names on the remote.' },
  { id: 'cups', act: 1, at: '10:10', len: 15, name: 'Game 1: Cup Stacking', lead: 'Shiloh', scene: 'game', no: 1, title: ['PARTNER', 'CUP STACK'], c: 'red', rules: ['Two partners. One stack of red cups.', 'Build the tower. Take it back down.', 'Fastest team wins the round.'], timer: M, music: 'games_a', prep: 'Red plastic cups.' },
  { id: 'bows', act: 1, at: '10:25', len: 15, name: 'Game 2: Bow Throw', lead: 'Shiloh', scene: 'game', no: 2, title: ['BOW', 'THROW'], c: 'green', rules: ['One partner throws. One partner is the target.', 'Every bow that sticks is a point.', 'Swap and go again.'], timer: M, music: 'games_b', prep: 'Christmas gift bows.' },
  { id: 'canes', act: 1, at: '10:40', len: 15, name: 'Game 3: Candy Cane', lead: 'Shiloh', scene: 'game', no: 3, title: ['CANDY CANE', 'CHALLENGE'], c: 'pink', rules: ['Candy cane on a string. No hands.', 'Hook as many as you can.', 'Most canes when time runs out wins.'], timer: M, music: 'games_a', prep: 'Candy canes and string.' },
  { id: 'winners', act: 1, at: '10:55', len: 5, name: 'Game winners', lead: 'Shiloh', scene: 'winners', music: 'celebrate', prep: 'Check the scores on the remote BEFORE you tap. Prizes ready.' },
  { id: 'zoay', act: 1, at: '11:00', len: 10, name: 'Zoay speaks', lead: 'Zoay Davis', scene: 'speaker', who: 'zoay', first: 'ZOAY', last: 'DAVIS', topic: 'Vision', c: 'cobalt', sting: 'intro_1', music: 'bed_speak', prep: 'Zoay ready at the side. Opens in prayer.' },
  { id: 'mom', act: 1, at: '11:10', len: 10, name: 'Mom speaks', lead: 'Leelee Davis', scene: 'speaker', who: 'mom', first: 'LEELEE', last: 'DAVIS', topic: 'A Word From Mommy', c: 'pink', sting: 'intro_2', music: 'bed_warm', prep: 'Mom ready. Tissues close.' },
  { id: 'lisa', act: 1, at: '11:20', len: 10, name: 'Lisa Harold speaks', lead: 'Lisa Harold', scene: 'speaker', who: 'lisa', first: 'LISA', last: 'HAROLD', topic: 'A Special Message', c: 'green', sting: 'intro_3', music: 'bed_warm', prep: 'Lisa ready.' },
  { id: 'stretch', act: 1, at: '11:30', len: 5, name: 'Movement break', lead: 'Chayil', scene: 'move', who: 'chayil', title: 'STRETCH', words: ['REACH UP', 'TOUCH TOES', 'ROLL IT OUT', 'TWIST', 'SHAKE IT', 'BREATHE'], c: 'sun', timer: 5 * M, auto: true, music: 'stretch', prep: 'Chayil up front.' },
  { id: 'victories', act: 1, at: '11:35', len: 15, name: 'Celebrating the Victories', lead: 'Mondoe Sr.', scene: 'picker', title: 'CELEBRATE THE VICTORIES', q: 'What are you proud of accomplishing in 2026?', c: 'red', music: 'victories', prep: 'Tap SPIN on the remote to pick who shares.' },
  { id: 'mentor', act: 1, at: '11:50', len: 10, name: 'Mentor Moment', lead: 'Everyone', scene: 'prompts', title: 'MENTOR MOMENT', sub: 'Find someone older. Find someone younger. Talk.', prompts: ['What was your favorite memory this year?', 'What was something difficult you overcame?', 'What is something you want to accomplish next year?', 'How can I help you?'], timer: 10 * M, auto: true, music: 'focus', prep: 'Pair older with younger. Dim lights near the end: the film is next.' },

  { id: 'film', act: 2, at: '12:00', len: 8.5, name: 'The 2026 Film', lead: 'Mondoe Sr.', scene: 'video', video: 'film', card: true, guard: true, prep: 'Lights off. Phones down. TV volume up.' },
  { id: 'comedy', act: 2, at: '12:15', len: 5, name: 'Comedy: Zayden', lead: 'Zayden', scene: 'comedy', who: 'zayden', sting: 'intro_5', prep: 'Sound buttons appear on the remote: use them on the punchlines.' },
  ...[['nov', 'NOVEMBER', 'Leader of the Month', 'cobalt'], ['dec', 'DECEMBER', 'Leader of the Month', 'green'], ['year', '2026', 'Leader of the Year', 'red']].flatMap(([k, a, b, c], i) => [
    { id: 'aw_' + k, act: 2, at: ['12:20', '12:26', '12:32'][i], len: 3, name: `Award: ${k === 'year' ? 'Leader of the Year' : a[0] + a.slice(1).toLowerCase() + ' Leader'}`, lead: 'Mondoe Sr. and Leelee', scene: 'award', award: k, top: a, bottom: b, c, music: 'awards_tension', prep: 'Pick the winner on the remote now. It stays hidden on the TV.' },
    { id: 'aw_' + k + '_r', act: 2, at: ['12:23', '12:29', '12:35'][i], len: 3, name: 'REVEAL the winner', lead: 'Mondoe Sr. and Leelee', scene: 'reveal', award: k, top: a, bottom: b, c, sting: 'reveal', music: 'victories', prep: 'Hand over the award. Photo. Let them talk.' },
  ]),
  { id: 'lunch', act: 2, at: '12:40', len: 45, name: 'Pizza lunch', lead: 'Josiah', scene: 'wall', title: 'LUNCH', sub: 'Pizza · Hot chocolate · Coffee · Dessert', timer: 45 * M, auto: true, music: 'lunch', prep: 'Josiah runs refreshments. Honor and Leeani help.' },
  { id: 'dance', act: 2, at: '1:25', len: 5, name: 'Family Line Dance', lead: 'Kairo', scene: 'move', who: 'kairo', title: 'LINE DANCE', words: ['RIGHT', 'RIGHT', 'LEFT', 'LEFT', 'BACK IT UP', 'TURN', 'CLAP', 'AGAIN'], beat: 104, c: 'pink', timer: 5 * M, auto: true, music: 'linedance', prep: 'Clear the floor.' },

  { id: 'jr', act: 3, at: '1:30', len: 10, name: 'Mondoe Jr. speaks', lead: 'Mondoe Davis Jr.', scene: 'speaker', who: 'jr', first: 'MONDOE', last: 'DAVIS JR.', topic: 'Communication and Team Building', c: 'cobalt', sting: 'intro_4', music: 'bed_speak', card: true, prep: 'That is you. Hand someone the remote, or keep it in your pocket.' },
  { id: 'jr2', act: 3, at: '1:35', len: 0, name: 'Your three points', lead: 'Mondoe Davis Jr.', scene: 'points', points: ['Communicate more effectively', 'Strengthen our relationships', 'Move as one team'], music: 'bed_speak', prep: 'Optional support screen while you talk.' },
  { id: 'blindfold', act: 3, at: '1:40', len: 15, name: 'Blindfold Challenge', lead: 'Zion', scene: 'game', no: 0, title: ['BLINDFOLD', 'CHALLENGE'], c: 'ink', rules: ['One partner can’t see. One partner can only talk.', 'Listen. Trust. Move.', 'Then switch.'], timer: 3 * M, music: 'blindfold', prep: 'Blindfolds. Clear path, nothing to trip on.' },
  { id: 'debrief', act: 3, at: '1:52', len: 3, name: 'Blindfold talk-back', lead: 'Zion', scene: 'prompts', title: 'WHAT DID WE LEARN?', sub: '', prompts: ['What made it easy to trust?', 'What made it hard to hear?', 'Where does this happen at home?'], music: 'focus', prep: 'Short and honest.' },
  { id: 'swot_s', act: 3, at: '1:55', len: 7, name: 'SWOT: Strengths', lead: 'Mondoe Sr.', scene: 'swot', q: 's', music: 'focus', prep: 'Type answers on the remote. They land on the TV live.' },
  { id: 'swot_w', act: 3, at: '2:02', len: 7, name: 'SWOT: Weaknesses', lead: 'Mondoe Sr.', scene: 'swot', q: 'w', music: 'focus', prep: 'Everyone gets a voice.' },
  { id: 'swot_o', act: 3, at: '2:09', len: 7, name: 'SWOT: Opportunities', lead: 'Mondoe Sr.', scene: 'swot', q: 'o', music: 'focus', prep: '' },
  { id: 'swot_t', act: 3, at: '2:16', len: 6, name: 'SWOT: Threats', lead: 'Mondoe Sr.', scene: 'swot', q: 't', music: 'focus', prep: '' },
  { id: 'swot_all', act: 3, at: '2:22', len: 3, name: 'SWOT: The full picture', lead: 'Mondoe Sr.', scene: 'swot', q: 'all', music: 'focus', prep: 'Take a photo of this screen.' },
  { id: 'reset', act: 3, at: '2:25', len: 5, name: 'Reset break', lead: 'Everyone', scene: 'wall', title: 'RESET', sub: 'Stretch. Refill. Back in five.', timer: 5 * M, auto: true, music: 'lunch', prep: 'Set out poster boards, magazines, scissors, glue, markers, stickers.' },

  { id: 'vb_intro', act: 4, at: '2:30', len: 10, name: 'Vision Boards: intro', lead: 'Shiloh', scene: 'vision', music: 'focus', card: true, prep: 'Shiloh runs this whole part.' },
  { id: 'vb_think', act: 4, at: '2:40', len: 10, name: 'Vision Boards: think', lead: 'Shiloh', scene: 'prompts', title: 'SEE IT FIRST', sub: 'Quiet. Write it down.', prompts: ['Faith: Who is God calling you to become?', 'Family: How will you show up at home?', 'Fitness: What will your body be able to do?', 'Finance: What will you build, save and give?'], timer: 10 * M, auto: true, music: 'visionboard', prep: 'Notebooks and pens.' },
  { id: 'vb_make', act: 4, at: '2:50', len: 50, name: 'Vision Boards: create', lead: 'Shiloh', scene: 'make', timer: 50 * M, auto: true, music: 'visionboard', prep: 'Let the room work. Nothing to press for 50 minutes.' },
  { id: 'vb_share', act: 4, at: '3:40', len: 15, name: 'Vision Boards: share', lead: 'Shiloh', scene: 'picker', title: 'SHOW US THE VISION', q: 'What’s on your board, and why?', c: 'pink', music: 'victories', prep: 'SPIN picks who shares.' },
  { id: 'vb_clean', act: 4, at: '3:55', len: 5, name: 'Cleanup', lead: 'Everyone', scene: 'move', title: 'CLEANUP', words: ['GRAB IT', 'STACK IT', 'TRASH IT', 'BEAT THE CLOCK'], c: 'green', timer: 5 * M, auto: true, music: 'games_b', prep: 'Trash bags.' },

  { id: 'refresh', act: 5, at: '4:00', len: 10, name: 'Refreshment break', lead: 'Josiah', scene: 'wall', title: 'REFRESH', sub: 'Drinks · Dessert · Move around', timer: 10 * M, auto: true, music: 'lunch', prep: 'Josiah and helpers.' },
  ...PILLARS.map((p, i) => ({ id: 'goal_' + p.id, act: 5, at: ['4:10', '4:15', '4:20', '4:25'][i], len: 5, name: `Family goal: ${p.t}`, lead: 'Mondoe Sr. and Leelee', scene: 'goal', p: p.id, music: 'focus', card: i === 0, prep: i ? '' : 'Agree on it out loud, then type it on the remote.' })),
  { id: 'goals_all', act: 5, at: '4:29', len: 1, name: 'Our four goals', lead: 'Mondoe Sr. and Leelee', scene: 'goals', music: 'victories', prep: 'Read them out together.' },
  { id: 'smart', act: 5, at: '4:30', len: 25, name: 'Personal SMART goals', lead: 'Everyone', scene: 'picker', title: '2027 GOALS', q: 'One goal each: Faith. Family. Fitness. Finance.', smart: true, c: 'green', timer: 2 * M, music: 'focus', prep: 'SPIN picks who is up and starts their two minutes. Younger ones bring their mentor.' },
  { id: 'celebrate', act: 5, at: '4:55', len: 5, name: 'Family celebration', lead: 'Everyone', scene: 'celebrate', music: 'celebrate', prep: 'Turn it up.' },

  { id: 'flex', act: 6, at: '5:00', len: 45, name: 'Family time', lead: 'Everyone', scene: 'wall', title: 'FAMILY TIME', sub: '', music: 'lunch', card: true, prep: 'No agenda. Catch up here if the day ran long.' },
  { id: 'charge', act: 6, at: '5:45', len: 2, name: 'Final Charge: the vision', lead: 'Mondoe Sr.', scene: 'charge', music: 'charge', prep: 'Bring everyone back. Lights low.' },
  { id: 'values', act: 6, at: '5:47', len: 4, name: 'Final Charge: DAVIS', lead: 'Mondoe Sr.', scene: 'values', music: 'charge', prep: 'Say each value together.' },
  { id: 'declare', act: 6, at: '5:51', len: 4, name: 'Final Charge: declarations', lead: 'Mondoe Sr.', scene: 'declare', music: 'charge', prep: 'Loud.' },
  { id: 'built', act: 6, at: '5:54', len: 1, name: 'What we built today', lead: 'Everyone', scene: 'monument', music: 'closing', prep: 'Everything the family typed today flies together into 2027. Let it play, about 20 seconds.' },
  { id: 'prayer', act: 6, at: '5:55', len: 2, name: 'Closing prayer', lead: 'Mondoe Sr.', scene: 'prayer', music: 'bed_warm', prep: 'Everybody in. Hands together.' },
  { id: 'photo', act: 6, at: '5:57', len: 3, name: 'Family photo', lead: 'Everyone', scene: 'photo', music: 'victories', prep: 'Phone on a stand. START on the remote runs a 10-second countdown.' },
  { id: 'closing', act: 6, at: '6:00', len: 0, name: 'Closing', lead: '', scene: 'monument', music: 'closing', prep: 'You did it.' },
];
export const SWOT = { s: ['STRENGTHS', 'What are we doing well?', 'green'], w: ['WEAKNESSES', 'Where do we need to improve?', 'red'], o: ['OPPORTUNITIES', 'What can we pursue together?', 'cobalt'], t: ['THREATS', 'What could keep us from who God called us to be?', 'pink'] };
export const freshData = () => ({ winners: { nov: '', dec: '', year: '' }, teams: [1, 2, 3, 4, 5].map(n => ({ name: 'Team ' + n, score: 0 })), swot: { s: [], w: [], o: [], t: [] }, goals: { faith: '', family: '', fitness: '', finance: '' }, picks: {}, person: {}, lisaTopic: '', blocks: [], phones: true });
export const fmt = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const plan = at => { let [h, m] = at.split(':').map(Number); if (h < 9) h += 12; return h * 60 + m; };

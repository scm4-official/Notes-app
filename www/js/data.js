/* Evolve — static content: moods, templates, prompts, quotes, badges */
(function () {
  const E = window.E;

  E.MOODS = [
    { v: 1, e: 'frown', n: 'Rough' }, { v: 2, e: 'annoyed', n: 'Low' }, { v: 3, e: 'meh', n: 'Okay' },
    { v: 4, e: 'smile', n: 'Good' }, { v: 5, e: 'laugh', n: 'Great' },
  ];
  E.moodOf = (v) => E.MOODS.find((m) => m.v === Math.round(v)) || null;

  E.FACTORS = [
    { id: 'sleep', e: 'bed-double', n: 'Slept well' }, { id: 'exercise', e: 'footprints', n: 'Exercise' }, { id: 'meditate', e: 'flower-2', n: 'Meditation' },
    { id: 'social', e: 'users', n: 'Social time' }, { id: 'outdoors', e: 'tree-deciduous', n: 'Outdoors' }, { id: 'deepwork', e: 'briefcase', n: 'Deep work' },
    { id: 'learning', e: 'library', n: 'Learning' }, { id: 'creative', e: 'palette', n: 'Creative' }, { id: 'healthy', e: 'salad', n: 'Ate well' },
    { id: 'junk', e: 'pizza', n: 'Junk food' }, { id: 'screen', e: 'smartphone', n: 'Too much screen' }, { id: 'stress', e: 'cloud-lightning', n: 'Stressed' },
    { id: 'late', e: 'moon', n: 'Slept late' }, { id: 'family', e: 'house', n: 'Family time' },
  ];

  E.AREAS = [
    { id: 'health', e: 'heart', n: 'Health' }, { id: 'career', e: 'briefcase', n: 'Career' }, { id: 'finance', e: 'wallet', n: 'Finance' },
    { id: 'learning', e: 'library', n: 'Learning' }, { id: 'relationships', e: 'handshake', n: 'Relationships' }, { id: 'fun', e: 'party-popper', n: 'Fun' },
    { id: 'environment', e: 'trees', n: 'Environment' }, { id: 'purpose', e: 'compass', n: 'Purpose' },
  ];

  E.COLORS = ['#46b236', '#0984e3', '#6c5ce7', '#00b894', '#e17055', '#e84393', '#f39c12', '#16a085', '#636e72'];
  E.NOTE_COLORS = ['', '#ffeaa7', '#fab1a0', '#a29bfe', '#81ecec', '#b8e994', '#fd79a8', '#dfe6e9'];

  // ---------- journal templates ----------
  E.JT = {
    free: { name: 'Free write', icon: 'pen-line', fields: [{ k: 'text', l: '', p: "What's on your mind?", r: 9 }] },
    checkin: { name: 'Mood check-in', icon: 'target', fields: [{ k: 'text', l: 'Note', p: 'Anything worth remembering about right now?', r: 3 }] },
    morning: {
      name: 'Morning plan', icon: 'sunrise', fields: [
        { k: 'grat', l: "I'm grateful for", p: 'Three things, big or small…', r: 3 },
        { k: 'focus', l: "Today's top 3", p: '1.\n2.\n3.', r: 3 },
        { k: 'mind', l: 'How I want to show up', p: 'Calm, curious, patient…', r: 2 },
        { k: 'block', l: 'What could get in my way?', p: '…and how will I handle it?', r: 2 },
      ],
    },
    evening: {
      name: 'Evening review', icon: 'moon', fields: [
        { k: 'wins', l: 'Wins today', p: 'Even small ones count.', r: 3 },
        { k: 'better', l: 'What could have gone better?', p: '', r: 3 },
        { k: 'lesson', l: 'What did I learn?', p: '', r: 2 },
        { k: 'tomorrow', l: 'First step tomorrow', p: 'One concrete action.', r: 2 },
      ],
    },
    gratitude: {
      name: 'Gratitude', icon: 'hand-heart', fields: [
        { k: 'g1', l: 'Grateful for #1', p: '', r: 2 }, { k: 'g2', l: 'Grateful for #2', p: '', r: 2 }, { k: 'g3', l: 'Grateful for #3', p: '', r: 2 },
        { k: 'thanks', l: 'Someone I want to thank', p: 'And how I will tell them.', r: 2 },
      ],
    },
    stoic: {
      name: 'Stoic review', icon: 'landmark', fields: [
        { k: 'well', l: 'What did I do well today?', p: '', r: 3 },
        { k: 'short', l: 'Where did I fall short?', p: 'Without self-punishment — just honesty.', r: 3 },
        { k: 'tomorrow', l: 'What will I do better tomorrow?', p: '', r: 3 },
      ],
    },
    cbt: {
      name: 'Thought record', icon: 'brain', fields: [
        { k: 'sit', l: 'Situation', p: 'What happened? Where, when, who?', r: 2 },
        { k: 'auto', l: 'Automatic thought', p: 'What went through my mind?', r: 2 },
        { k: 'emo', l: 'Emotions (0–100)', p: 'Anxious 70, ashamed 40…', r: 2 },
        { k: 'for', l: 'Evidence for the thought', p: '', r: 2 },
        { k: 'against', l: 'Evidence against it', p: '', r: 2 },
        { k: 'balanced', l: 'A more balanced thought', p: '', r: 2 },
      ],
    },
    decision: {
      name: 'Decision log', icon: 'scale', fields: [
        { k: 'dec', l: 'The decision', p: '', r: 2 }, { k: 'opts', l: 'Options considered', p: '', r: 3 },
        { k: 'why', l: 'Why I chose this', p: '', r: 3 }, { k: 'expect', l: 'What I expect to happen', p: 'Include a confidence % (e.g. 70%).', r: 2 },
        { k: 'review', l: 'Review on (date) & outcome', p: 'Come back and fill this in later.', r: 2 },
      ],
    },
    braindump: { name: 'Brain dump', icon: 'tornado', fields: [{ k: 'text', l: '', p: 'Everything in your head, unfiltered. Sort it later.', r: 12 }] },
  };
  E.JT_ORDER = ['free', 'morning', 'evening', 'gratitude', 'stoic', 'cbt', 'decision', 'braindump'];

  // ---------- note templates ----------
  E.NT = [
    { id: 'blank', n: 'Blank note', e: 'square-pen', t: '', b: '' },
    { id: 'book', n: 'Book notes', e: 'book-open', t: 'Book: ', b: '**Author:** \n**Started:** \n\n## Why I am reading this\n\n## Key ideas\n- \n\n## Quotes worth keeping\n> \n\n## How I will apply this\n- [ ] \n' },
    { id: 'learn', n: 'Learning log', e: 'brain', t: 'Learning: ', b: '## What I studied\n\n## Explain it simply\n(Teach it to a 12-year-old.)\n\n## Gaps — what is still fuzzy\n- \n\n## Next steps\n- [ ] \n' },
    { id: 'idea', n: 'Idea', e: 'lightbulb', t: 'Idea: ', b: '## The idea\n\n## Why it matters\n\n## Smallest test I can run this week\n- [ ] \n' },
    { id: 'meeting', n: 'Meeting', e: 'calendar-days', t: 'Meeting: ', b: '**Date:** \n**People:** \n\n## Agenda\n- \n\n## Notes\n\n## Decisions\n- \n\n## Action items\n- [ ] \n' },
    { id: 'project', n: 'Project plan', e: 'rocket', t: 'Project: ', b: '## Outcome\nWhat does "done" look like?\n\n## Milestones\n- [ ] \n- [ ] \n\n## Risks\n- \n\n## Next action\n- [ ] \n' },
    { id: 'lesson', n: 'Lesson learned', e: 'mirror-round', t: 'Lesson: ', b: '## What happened\n\n## What I expected vs. what occurred\n\n## What I will do differently\n- [ ] \n' },
    { id: 'weekly', n: 'Weekly plan', e: 'calendar', t: 'Week plan', b: '## Top 3 outcomes\n1. \n2. \n3. \n\n## Mon–Fri\n- [ ] \n\n## Not doing this week\n- \n' },
    { id: 'list', n: 'Checklist', e: 'circle-check', t: 'Checklist', b: '- [ ] \n- [ ] \n- [ ] \n' },
  ];

  E.NOTEBOOKS_DEFAULT = [
    { id: 'nb_inbox', name: 'Inbox', e: 'inbox' }, { id: 'nb_ideas', name: 'Ideas', e: 'lightbulb' },
    { id: 'nb_learn', name: 'Learning', e: 'library' }, { id: 'nb_life', name: 'Life', e: 'sprout' },
  ];

  // ---------- prompts ----------
  E.PROMPTS = [
    ['Gratitude', 'What small thing made today easier?'], ['Gratitude', 'Who made a difference to you recently — have you told them?'],
    ['Gratitude', 'What do you have now that you once wished for?'], ['Gratitude', 'Which ordinary moment today deserves a second look?'],
    ['Reflection', 'What did I avoid today, and what was I really avoiding?'], ['Reflection', 'When did I feel most like myself today?'],
    ['Reflection', 'What drained my energy, and what refilled it?'], ['Reflection', 'If I could replay today, what would I change?'],
    ['Reflection', 'What am I tolerating that I should not?'], ['Reflection', 'What did I learn about myself this week?'],
    ['Growth', 'Which skill am I improving, and what did practice look like this week?'], ['Growth', 'What feedback have I been resisting?'],
    ['Growth', 'What mistake taught me the most recently?'], ['Growth', 'What would 1% better look like tomorrow?'],
    ['Growth', 'What would I attempt if failing were fine?'], ['Growth', 'What is one uncomfortable thing I can do today that my future self will thank me for?'],
    ['Mindset', 'What story am I telling myself about this problem — is it fully true?'], ['Mindset', 'What is within my control today, and what is not?'],
    ['Mindset', 'Which belief is holding me back, and where did it come from?'], ['Mindset', 'What would I tell a friend in my exact situation?'],
    ['Mindset', 'What am I worried about that probably will not happen?'], ['Mindset', 'What does enough look like for me?'],
    ['People', 'Who do I want to reconnect with?'], ['People', 'Where did I listen well today? Where did I not?'],
    ['People', 'Whose approval am I chasing, and does it matter?'], ['People', 'What did someone do today that I admired?'],
    ['Future', 'Describe an ordinary, great day one year from now.'], ['Future', 'What do I want to be known for?'],
    ['Future', 'What will I be glad I did by next month?'], ['Future', 'What is the smallest next step on my biggest goal?'],
    ['Future', 'What would I do with an extra hour every day?'], ['Values', 'Which of my values did I live out today?'],
    ['Values', 'Where did my actions and my values disagree?'], ['Values', 'What am I saying yes to that I should say no to?'],
    ['Focus', 'What is the one thing that would make everything else easier?'], ['Focus', 'What deserves less of my attention?'],
    ['Focus', 'When was I most focused this week, and what made that possible?'], ['Body', 'How does my body feel right now? What does it need?'],
    ['Body', 'What did I eat, move, and sleep like — and how did it show up in my mood?'], ['Joy', 'What made me laugh recently?'],
    ['Joy', 'What would a playful version of me do this weekend?'], ['Joy', 'What is something I have always wanted to try?'],
  ];
  E.promptOfDay = (offset) => { const k = E.seeded(E.today()) + (offset || 0); return E.PROMPTS[k % E.PROMPTS.length]; };

  // ---------- quotes (original) ----------
  E.QUOTES = [
    'Small steps, repeated daily, outrun big plans made once.', 'Consistency is a quiet kind of courage.', 'You are allowed to be a work in progress and a masterpiece at once.',
    'Motivation gets you started; systems keep you going.', 'Write it down. Thoughts get honest when they have to fit on a page.', 'Progress is rarely loud.',
    'Do the next right thing, then the one after that.', 'A bad day logged is a lesson; a bad day ignored is a pattern.', 'Rest is part of the work, not a reward for it.',
    'Compare yourself to who you were last month, not to who someone else appears to be.', 'Attention is the most honest budget you keep.', 'Clarity comes from action more often than from thinking.',
    'Start before you feel ready; readiness is a side effect.', 'Your habits are votes for the person you are becoming.', 'Be kind to the version of you who is still learning.',
    'Discipline is remembering what you want when you do not feel like it.', 'Slow is fine. Stopped is the only real failure mode.', 'What you measure gently, you improve steadily.',
    'Fewer things, done fully.', 'Every expert was once confused by the basics.', 'Reflection turns experience into wisdom.', 'The best time to plan is before the day starts running you.',
    'Done imperfectly beats perfectly postponed.', 'Protect your mornings and your mornings will protect you.', 'Ask a better question and the day gets simpler.',
    'You do not need more time; you need fewer open loops.', 'Courage is just fear that has decided to walk anyway.', 'Make the right thing easy and the wrong thing a little harder.',
    'Today is a rehearsal for the life you are designing.', 'Gratitude is attention pointed at what is already working.',
  ];
  E.quoteOfDay = () => E.QUOTES[E.seeded('q' + E.today()) % E.QUOTES.length];

  // ---------- onboarding starter habits ----------
  E.STARTERS = {
    health: [{ n: 'Drink water', e: 'droplet', target: 8, unit: 'glasses' }, { n: 'Move for 30 minutes', e: 'footprints' }, { n: 'In bed by 11 pm', e: 'bed-double' }],
    learning: [{ n: 'Read', e: 'book-open', target: 20, unit: 'pages' }, { n: 'Learn one new thing', e: 'brain' }],
    mind: [{ n: 'Meditate', e: 'flower-2', target: 10, unit: 'min' }, { n: 'Gratitude note', e: 'hand-heart' }, { n: 'No phone first hour', e: 'phone-off' }],
    career: [{ n: 'Deep work block', e: 'briefcase', target: 2, unit: 'hours' }, { n: 'Plan tomorrow', e: 'calendar-days' }],
    finance: [{ n: 'Log expenses', e: 'wallet' }],
    social: [{ n: 'Reach out to someone', e: 'message-circle' }],
  };
  E.FOCUS_AREAS = [['health', 'heart', 'Health & fitness'], ['learning', 'library', 'Learning'], ['mind', 'flower-2', 'Mindfulness'], ['career', 'briefcase', 'Career'], ['finance', 'wallet', 'Finance'], ['social', 'handshake', 'Relationships']];

  E.LEVELS = ['Seedling', 'Sprout', 'Explorer', 'Builder', 'Craftsperson', 'Strategist', 'Sage', 'Luminary', 'Master', 'Legend'];

  // ---------- badges (tests run against E.summary()) ----------
  E.BADGES = [
    { id: 'first', e: 'pen-line', n: 'First words', d: 'Write your first journal entry', test: (s) => s.entries >= 1 },
    { id: 'streak3', e: 'flame', n: 'On a roll', d: '3-day journaling streak', test: (s) => s.bestStreak >= 3 },
    { id: 'streak7', e: 'calendar-days', n: 'Week warrior', d: '7-day journaling streak', test: (s) => s.bestStreak >= 7 },
    { id: 'streak30', e: 'trophy', n: 'Unbreakable', d: '30-day journaling streak', test: (s) => s.bestStreak >= 30 },
    { id: 'entries25', e: 'notebook-pen', n: 'Chronicler', d: '25 journal entries', test: (s) => s.entries >= 25 },
    { id: 'notes10', e: 'sticky-note', n: 'Note taker', d: 'Create 10 notes', test: (s) => s.notes >= 10 },
    { id: 'words5k', e: 'library', n: 'Wordsmith', d: 'Write 5,000 words', test: (s) => s.words >= 5000 },
    { id: 'habit50', e: 'circle-check', n: 'Habit builder', d: 'Complete 50 habit check-ins', test: (s) => s.habitChecks >= 50 },
    { id: 'hstreak7', e: 'zap', n: 'Locked in', d: 'Reach a 7-day habit streak', test: (s) => s.bestHabitStreak >= 7 },
    { id: 'hstreak21', e: 'gem', n: 'Habit formed', d: 'Reach a 21-day habit streak', test: (s) => s.bestHabitStreak >= 21 },
    { id: 'tasks25', e: 'target', n: 'Finisher', d: 'Complete 25 tasks', test: (s) => s.tasksDone >= 25 },
    { id: 'focus300', e: 'timer', n: 'Deep diver', d: '5 hours of focus time', test: (s) => s.focusMin >= 300 },
    { id: 'goal1', e: 'flag', n: 'Goal getter', d: 'Complete a goal', test: (s) => s.goalsDone >= 1 },
    { id: 'review1', e: 'search', n: 'Reviewer', d: 'Finish a weekly review', test: (s) => s.reviews >= 1 },
    { id: 'wheel1', e: 'ferris-wheel', n: 'Self-aware', d: 'Score your life wheel', test: (s) => s.wheels >= 1 },
    { id: 'lvl5', e: 'award', n: 'Level 5', d: 'Reach level 5', test: (s) => s.level >= 5 },
  ];
})();

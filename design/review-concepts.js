/* Selectable client-review concepts from the 16 September handoff. */
/* ─── Programme detail ─── */
var programmeDetails = {
  jumpstart: {
    eyebrow: 'Programme · Consistency sprint',
    title: '15 Day Jumpstart',
    tagline: 'Help creators post consistent, meaningful content for 15 days straight — without burnout.',
    cover: 'mrv7jw0u-15_day_jumpstart_cover.png',
    chips: [['Challenge type','15-Day Consistency Sprint'],['Focus','Daily micro-prompts + Accountability Streaks'],['Difficulty','Beginner'],['Duration','15 Days']],
    about: [
      'The 15 Day Jumpstart is a focused 15-day sprint built to get you publishing before motivation runs out. Instead of planning for months, you start small, publish daily and let the streak do the heavy lifting.',
      'Each day gives you one clear prompt, a short reflection and an accountability check-in, so the habit forms around action rather than intention.'
    ],
    outcomes: [
      'Publish consistently for 15 days without burning out',
      'Turn one strong idea into a repeatable daily rhythm',
      'Leave with a streak, a plan and proof you can keep going'
    ],
    weeks: [
      { label:'Days 1–5', title:'Set your foundation', body:'Clarify your themes and the intention that will carry you through the sprint.' },
      { label:'Days 6–10', title:'Build the rhythm', body:'Publish a daily micro-prompt and protect your streak with a simple routine.' },
      { label:'Days 11–15', title:'Make it stick', body:'Reflect, adjust and turn your 15-day momentum into a habit you keep.' }
    ],
    includes: ['Daily task prompts','Matched Studio lessons','Accountability check-ins','Completion badge + XP']
  },
  foundation: {
    eyebrow: 'Programme · Foundation builder',
    title: '30 Day Foundation',
    tagline: 'Build the foundations of a sustainable creative practice over 30 days — one clear habit at a time.',
    cover: 'mrv834ik-30_days_foundation.png',
    chips: [['Challenge type','30-Day Foundation Builder'],['Focus','Core habits + Audience foundations'],['Difficulty','Beginner'],['Duration','30 Days']],
    about: [
      'The 30 Day Foundation gives you the space to build a creative practice that lasts. Over four weeks you layer the habits, systems and audience understanding that everything else is built on.',
      'It is slower and deeper than a sprint: each week focuses on one foundation and gives you the room to make it yours before adding the next.'
    ],
    outcomes: [
      'Establish a weekly rhythm you can sustain year-round',
      'Understand the audience your work is really for',
      'Build a content system you can return to again and again'
    ],
    weeks: [
      { label:'Days 1–10', title:'Find your foundation', body:'Define your themes, your audience and the promise your work makes.' },
      { label:'Days 11–20', title:'Strengthen the craft', body:'Sharpen your format, voice and process through consistent practice.' },
      { label:'Days 21–30', title:'Make it repeatable', body:'Turn 30 days of work into a system you can run on autopilot.' }
    ],
    includes: ['Weekly focus modules','Matched Studio lessons','Progress reflections','Completion badge + XP']
  },
  growth: {
    eyebrow: 'Programme · Growth system',
    title: '30 Day Growth',
    tagline: 'Turn audience growth into a repeatable system over 30 days — without chasing every trend.',
    cover: 'assets/tristan/auth-creator-camera.jpg',
    chips: [['Challenge type','30-Day Growth System'],['Focus','Audience growth + Sustainable systems'],['Difficulty','Advanced'],['Duration','30 Days']],
    about: [
      'The 30 Day Growth programme is for creators who already publish consistently and want to grow with intent rather than luck. Over four weeks you build a system for reaching new people without losing the voice that brought your current audience in.',
      'You will map how discovery actually works on your platforms, learn to design content that travels, and build repeatable loops that compound instead of one-off spikes.'
    ],
    outcomes: [
      'Reach new audiences with content designed to travel',
      'Turn one-off wins into repeatable growth loops',
      'Grow without diluting the voice your audience knows'
    ],
    weeks: [
      { label:'Days 1–10', title:'Map your discovery', body:'Understand how new people actually find you on each platform.' },
      { label:'Days 11–20', title:'Design for reach', body:'Shape formats and hooks that travel while staying true to your voice.' },
      { label:'Days 21–30', title:'Build the loop', body:'Turn what worked into a repeatable system you can run again.' }
    ],
    includes: ['Weekly growth modules','Matched Studio lessons','Reach experiments','Completion badge + XP']
  }
};

function programmeDetailMarkup(detail) {
  var chips = detail.chips.map(function(chip) {
    return '<span class="pd-chip">' + chip[0] + ': <strong>' + chip[1] + '</strong></span>';
  }).join('');
  var outcomes = detail.outcomes.map(function(outcome) {
    return '<div class="pd-outcome"><span class="pd-outcome-icon"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg></span><span>' + outcome + '</span></div>';
  }).join('');
  var weeks = detail.weeks.map(function(week) {
    return '<div class="pd-week"><div class="pd-week-label">' + week.label + '</div><h3>' + week.title + '</h3><p>' + week.body + '</p></div>';
  }).join('');
  var includes = detail.includes.map(function(item) {
    return '<div class="pd-include"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"/></svg><span>' + item + '</span></div>';
  }).join('');
  return '' +
    '<button class="studio-back" type="button" onclick="backToProgrammes()"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 18l-6-6 6-6"/></svg>Back to programmes</button>' +
    '<div class="pd-hero">' +
      '<div class="pd-hero-media" style="background-image:url(\'' + detail.cover + '\')"></div>' +
      '<div class="pd-hero-body">' +
        '<div class="pd-eyebrow">' + detail.eyebrow + '</div>' +
        '<h1 class="pd-title">' + detail.title + '</h1>' +
        '<p class="pd-tagline">' + detail.tagline + '</p>' +
        '<div class="pd-chips">' + chips + '</div>' +
        '<div class="pd-hero-actions">' +
          '<button class="pd-cta" type="button" onclick="beginProgramme(\'' + detail.title + '\')">Begin programme</button>' +
          '<button class="studio-secondary" type="button" onclick="showStudioActionToast(\'Saved to your library\')">Save for later</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<section class="pd-section pd-about">' +
      '<div class="pd-about-copy"><div class="pd-section-head"><h2>About this programme</h2></div>' + detail.about.map(function(p) { return '<p>' + p + '</p>'; }).join('') + '</div>' +
      '<div class="pd-outcomes"><h3>What you will achieve</h3>' + outcomes + '</div>' +
    '</section>' +
    '<section class="pd-section"><div class="pd-section-head"><h2>What you\'ll cover</h2><p>Structured so each step builds on the last.</p></div><div class="pd-weeks">' + weeks + '</div></section>' +
    '<section class="pd-section"><div class="pd-section-head"><h2>What\'s included</h2></div><div class="pd-includes">' + includes + '</div></section>' +
    '<section class="pd-final"><div><h2>Ready to begin ' + detail.title + '?</h2><p>Your first task unlocks as soon as you start.</p></div><button class="pd-cta" type="button" onclick="beginProgramme(\'' + detail.title + '\')">Begin programme</button></section>';
}

function openProgrammeDetail(key) {
  var detail = programmeDetails[key];
  if (!detail) return;
  hideAppScreens();
  document.getElementById('programmeDetailContent').innerHTML = programmeDetailMarkup(detail);
  document.getElementById('programmeDetailScreen').classList.add('active');
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  document.querySelector('[data-od-id="nav-challenge"]').classList.add('active');
  syncMobileNav('programs');
  var scroller = document.querySelector('.home-content');
  if (scroller) scroller.scrollTop = 0;
}

function backToProgrammes() { showChallengePage(); }

function beginProgramme(title) { showStudioActionToast(title + ' started'); }

var programmeStartFailures = {};

function startProgramme(button, key) {
  if (!button || button.disabled || button.classList.contains('is-loading')) return;
  clearProgrammeError(button);
  button.classList.add('is-loading');
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.innerHTML = '<span class="ch-pg-card-btn-spinner" aria-hidden="true"></span>Starting…';
  setTimeout(function() {
    var stillOnProgrammes = document.getElementById('challengePage').classList.contains('active');
    resetProgrammeButton(button);
    if (!stillOnProgrammes) return;
    if (programmeStartFailures[key]) {
      showProgrammeError(button, 'Couldn\'t start this programme. Nothing was started — please try again.');
      return;
    }
    openProgrammeDetail(key);
  }, 650);
}

function resetProgrammeButton(button) {
  if (!button) return;
  button.classList.remove('is-loading');
  button.disabled = false;
  button.removeAttribute('aria-busy');
  button.textContent = 'Start programme';
}

function programmeErrorSlot(button) {
  var card = button && button.closest ? button.closest('.ch-pg-card') : null;
  return card ? card.querySelector('.ch-pg-card-error') : null;
}

function showProgrammeError(button, message) {
  var slot = programmeErrorSlot(button);
  if (!slot) return;
  var text = slot.querySelector('.ch-pg-card-error-text');
  if (text) text.textContent = message;
  slot.classList.add('active');
}

function clearProgrammeError(button) {
  var slot = programmeErrorSlot(button);
  if (slot) slot.classList.remove('active');
}

/* ─── Home dashboard samples — prototype: 3 directions ─── */
var homeSampleState = { option: 1 };

var homeChallenges = [
  { duration: '15 Day', level: 'Beginner', title: 'The<br>Jump Start', plainTitle: 'The Jump Start', sub: 'Challenge', blurb: 'Build a consistent posting rhythm in 15 days.', available: true },
  { duration: '30 Day', level: 'Intermediate', title: 'The<br>Foundation', plainTitle: 'The Foundation', sub: 'Challenge', blurb: 'Go deeper and build an audience that returns.', available: false }
];

var homeMoreChallenges = [
  { duration: '30 Day', level: 'Advanced', plainTitle: 'The Growth', blurb: 'Turn audience growth into a repeatable system.', available: true },
  { duration: '21 Day', level: 'Beginner', plainTitle: 'First 100 Fans', blurb: 'Build the foundations of an audience that shows up.', available: true },
  { duration: '7 Day', level: 'Beginner', plainTitle: 'The Comeback', blurb: 'Restart a paused publishing habit in one short week.', available: true }
];

function connectAccountsFromHome() {
  showSettings();
  var tabs = Array.from(document.querySelectorAll('.st-tab'));
  var account = tabs.find(function(tab) { return tab.textContent.trim() === 'Account'; });
  if (account) switchSettingsTab('account', account);
  showStudioActionToast('Connect your accounts to activate insights');
}

function homeChallengeCard(c) {
  var meta = '<span class="challenge-card-meta-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg> ' + c.duration + '</span><span class="challenge-card-meta-item"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4v16"></path><path d="M2 8h18"></path><path d="M2 12h18"></path><path d="M2 16h18"></path></svg> ' + c.level + '</span>';
  var action = c.available
    ? '<button class="btn-gray-pill" type="button" onclick="startStage2()">Start challenge</button>'
    : '<button class="btn-gray-pill" type="button" disabled aria-disabled="true">Available after Jump Start</button>';
  return '<div class="challenge-card-home"><div class="challenge-card-meta">' + meta + '</div><div class="challenge-card-body"><div class="challenge-card-title">' + c.title + '</div><div class="challenge-card-subtitle">' + c.sub + '</div>' + action + '</div></div>';
}

function homePlanCard() {
  return '<div class="challenge-card-home"><div class="challenge-card-meta"><span class="challenge-card-meta-item">Free plan</span><span class="challenge-card-meta-item">Creator</span></div><div class="challenge-card-body"><div class="plan-card-title">You are on the Free plan</div><p class="plan-card-copy">Upgrade to Creator for the full Studio, premium masterclasses and connected analytics.</p><button class="hs-plan-btn" type="button" onclick="openStudioUpgrade()">See Creator plan</button></div></div>';
}

function homeChallengeRow(c, index) {
  var action = c.available
    ? '<button class="hs-plan-btn" type="button" onclick="startStage2()">Start</button>'
    : '<button class="hs-plan-btn" type="button" disabled aria-disabled="true">Available after Jump Start</button>';
  return '<div class="hse-row' + (c.available ? '' : ' is-locked') + '">' +
    '<span class="hse-num">' + (index + 1 < 10 ? '0' : '') + (index + 1) + '</span>' +
    '<div class="hse-row-main"><h3>' + c.plainTitle + '</h3><p>' + c.duration + ' · ' + c.level + ' · ' + c.blurb + '</p></div>' +
    '<span class="hse-avail' + (c.available ? ' on' : '') + '">' + (c.available ? 'Available now' : 'Locked') + '</span>' + action +
  '</div>';
}

function homeSampleOne() {
  return '<div class="home-hero">' +
      '<div class="hero-card-primary"><div><h2>Start Your<br>First Challenge.</h2><p>Lets help you get set up for your first creative challenge.</p></div><div class="hero-card-btn"><button class="btn-white-pill" onclick="startStage2()" style="font-weight:700;">Get Started</button></div></div>' +
      '<div class="hero-card-secondary"><div><h2>View Your<br><span>Insights.</span></h2><p>Set up your social accounts to activate analytics.</p></div><div class="hero-card-btn"><button class="btn-black-pill" onclick="connectAccountsFromHome()">Connect Accounts</button></div></div>' +
    '</div>' +
    '<h2 class="home-section-heading">Browse Popular Challenges</h2>' +
    '<div class="challenge-grid">' + homeChallengeCard(homeChallenges[0]) + homeChallengeCard(homeChallenges[1]) + homePlanCard() + '</div>';
}

function homeChallengePanel(c, cover) {
  var action = c.available
    ? '<button class="hs-plan-btn" type="button" onclick="startStage2()">Start challenge</button>'
    : '<button class="hs-plan-btn" type="button" disabled aria-disabled="true">Available after Jump Start</button>';
  return '<article class="hsb-panel">' +
    '<div class="hsb-panel-media"><img src="' + cover + '" alt="" onerror="this.remove()"><span class="hsb-panel-avail' + (c.available ? ' on' : '') + '">' + (c.available ? 'Available now' : 'Locked') + '</span></div>' +
    '<div class="hsb-panel-body"><h3>' + c.plainTitle + '</h3><p>' + c.duration + ' · ' + c.level + '</p><p class="hsb-panel-blurb">' + c.blurb + '</p>' + action + '</div>' +
  '</article>';
}

function homeProgrammeCard(c, cover, eyebrow, stateTopRight) {
  var state = c.available ? '<span class="hsc-state on">Available now</span>' : '<span class="hsc-state">Locked</span>';
  var action = c.available
    ? '<button class="hsc-action" type="button" onclick="startStage2()">Start challenge</button>'
    : '<button class="hsc-action" type="button" disabled aria-disabled="true">Unlocks later</button>';
  var media = cover ? '<div class="hsc-media"><img src="' + cover + '" alt="" onerror="this.remove()"></div>' : '';
  return '<article class="hsc-card' + (cover ? ' has-media' : '') + (stateTopRight ? ' hsc-card--state-tr' : '') + '">' + media +
    '<div class="hsc-body">' +
      (stateTopRight ? state : '') +
      '<div class="hsc-eyebrow">' + (eyebrow || 'Programme') + '</div>' +
      '<h3 class="hsc-title">' + c.plainTitle + '</h3>' +
      '<div class="hsc-meta"><span>' + c.duration + '</span><span class="hsc-dot"></span><span>' + c.level + '</span></div>' +
      '<p class="hsc-desc">' + c.blurb + '</p>' +
      '<div class="hsc-foot">' + (stateTopRight ? action : state + action) + '</div>' +
    '</div>' +
  '</article>';
}

function homeSampleTwo() {
  return '<div class="hsb">' +
      '<section class="hsb-hero">' +
        '<div class="hsb-hero-body">' +
          '<div class="hsb-hero-kicker">Welcome to Contentual</div>' +
          '<h2 class="hsb-hero-title">Start your first challenge.</h2>' +
          '<p class="hsb-hero-sub">Pick a programme, set your rhythm and publish your first piece — we guide every step.</p>' +
          '<div class="hsb-hero-actions"><button class="hsb-start" type="button" onclick="startStage2()">Start your first challenge</button><button class="hsb-connect" type="button" onclick="connectAccountsFromHome()">Connect accounts</button></div>' +
        '</div>' +
      '</section>' +
      '<div class="hsb-plan hsb-plan--bold" style="margin-bottom:20px;">' +
        '<span class="hsb-plan-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg></span>' +
        '<div class="hsb-plan-copy"><strong>You are on the Free plan</strong><span>Upgrade to Creator for the full Studio, masterclasses and connected analytics.</span></div>' +
        '<button class="hsb-plan-cta" type="button" onclick="openStudioUpgrade()">See Creator plan</button>' +
      '</div>' +
      '<h2 class="home-section-heading" style="margin-bottom:20px;">Browse Popular Challenges</h2>' +
      '<div class="hsb-grid">' +
        homeProgrammeCard(homeChallenges[0], null, 'Challenge', true) +
        homeProgrammeCard(homeChallenges[1], null, 'Challenge', true) +
        homeProgrammeCard(homeMoreChallenges[0], null, 'Challenge', true) +
      '</div>' +
    '</div>';
}

function homeSampleThree() {
  return '<div class="hsb">' +
      '<div class="hss-start">' +
        '<div><div class="hss-kicker">Get started</div><h2 class="hss-start-title">Start your first challenge.</h2><p class="hss-start-sub">Pick a programme, set your rhythm and publish your first piece.</p></div>' +
        '<div class="hss-start-actions"><button class="btn-white-pill" type="button" onclick="startStage2()">Start your first challenge</button><button class="hss-ghost" type="button" onclick="connectAccountsFromHome()">Connect accounts</button></div>' +
      '</div>' +
      '<div class="hsb-plan hsb-plan--bold hsb-plan--w3" style="margin-bottom:20px;">' +
        '<span class="hsb-plan-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg></span>' +
        '<div class="hsb-plan-copy"><strong>You are on the Free plan</strong><span>Upgrade to Creator for the full Studio, masterclasses and connected analytics.</span></div>' +
        '<button class="hsb-plan-cta" type="button" onclick="openStudioUpgrade()">See Creator plan</button>' +
      '</div>' +
      '<h2 class="home-section-heading" style="margin-bottom:20px;">Browse Popular Challenges</h2>' +
      '<div class="hsb-grid">' + homeProgrammeCard(homeChallenges[0], 'mrv7jw0u-15_day_jumpstart_cover.png', 'Challenge', true) + homeProgrammeCard(homeChallenges[1], 'mrv834ik-30_days_foundation.png', 'Challenge', true) + '</div>' +
    '</div>';
}

function homeChallengeTile(c) {
  var action = c.available
    ? '<button class="hs-plan-btn" type="button" onclick="startStage2()">Start challenge</button>'
    : '<button class="hs-plan-btn" type="button" disabled aria-disabled="true">Available after Jump Start</button>';
  return '<section class="hs3-tile hs3-challenge"><div class="hs3-chips"><span>' + c.duration + '</span><span>' + c.level + '</span><span class="hs3-avail' + (c.available ? ' on' : '') + '">' + (c.available ? 'Available now' : 'Locked') + '</span></div><h3>' + c.plainTitle + '</h3><p>' + c.blurb + '</p>' + action + '</section>';
}

function homeSampleFour() {
  return '<div class="hse">' +
      '<div class="hse-top">' +
        '<section class="hse-hero"><img class="hse-hero-img" src="mrv7jw0u-15_day_jumpstart_cover.png" alt="" onerror="this.remove()"><div class="hse-hero-scrim"></div><div class="hse-hero-body"><div class="hse-kicker">Welcome to Contentual</div><h2 class="hse-headline">Start your first challenge.</h2><p class="hse-sub">Pick a programme, set your rhythm and publish your first piece — we guide every step.</p><div class="hse-actions"><button class="hse-primary" type="button" onclick="startStage2()">Start your first challenge</button><button class="hse-ghost" type="button" onclick="connectAccountsFromHome()">Connect accounts</button></div></div></section>' +
        '<aside class="hse-aside"><div class="hse-aside-card hse-aside-card--grey"><div class="hse-kicker">Free plan</div><h3>Upgrade to Creator</h3><p>The full Studio, premium masterclasses and connected analytics.</p><button class="hs-plan-btn" type="button" onclick="openStudioUpgrade()">See Creator plan</button></div></aside>' +
      '</div>' +
      '<div class="hse-list"><div class="hse-list-head"><span>Programmes</span><span>02 programmes</span></div>' + homeChallengeRow(homeChallenges[0], 0) + homeChallengeRow(homeChallenges[1], 1) + '</div>' +
    '</div>';
}

function renderHomeSample(option) {
  var host = document.getElementById('homeSampleHost');
  if (!host) return;
  host.innerHTML = option === 2 ? homeSampleTwo() : option === 3 ? homeSampleThree() : option === 4 ? homeSampleFour() : homeSampleOne();
}

function switchHomeSample(option, button) {
  homeSampleState.option = option;
  var group = button ? button.closest('.ch-tags') : document.querySelector('.ch-tags--static');
  if (group) {
    group.querySelectorAll('.ch-tag').forEach(function(tag) {
      var selected = tag === button;
      tag.classList.toggle('active', selected);
      tag.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }
  renderHomeSample(option);
}

renderHomeSample(homeSampleState.option);

/* ─── Programs · Daily Tasks samples — prototype: 3 directions ─── */
var taskSampleState = { option: 1 };
var taskFocusIndex = 1;

var taskDays = [
  { day: 'Day 1', dow: 'Fri', title: 'Set Your Intentions', desc: 'Write Down Your Goal For This Challenge (E.G., "Post 5 Reels In 2 Weeks").', promptLabel: 'Prompt Tip:', prompt: 'Why Do You Want To Be More Consistent?', note: 'The More Specific Your "Why," The Easier It Is To Stay Motivated.', state: 'complete', actions: [] },
  { day: 'Day 2', dow: 'Sat', title: 'Define Your Core Themes', desc: 'Pick 3 Main Content Pillars (E.G., Education, Lifestyle, Behind-The-Scenes).', promptLabel: 'Prompt:', prompt: 'Which Topics Do You Feel Most Confident About Sharing?', state: 'current', actions: ['Add to idea list', 'View examples'] },
  { day: 'Day 3', dow: 'Sun', title: 'Create And Post 1 Piece Of Content Using Your Top Theme.', desc: 'Pick 3 Main Content Pillars (E.G., Education, Lifestyle, Behind-The-Scenes).', promptLabel: 'Prompt Tip:', prompt: 'How Did It Feel To Post Again Today?', note: 'Focus On Progress Over Perfection.', state: 'upcoming', actions: ['Add post link'] },
  { day: 'Day 4', dow: 'Mon', title: 'Reflection & Review', desc: 'Check Your Analytics For Yesterday\'s Post.', promptLabel: 'Prompt:', prompt: 'What Performed Better Than Expected?', state: 'locked', actions: ['Add to idea list', 'View examples'] },
  { day: 'Day 5', dow: 'Tue', title: 'Rest & Recharge', desc: 'Take the day off — consistency includes recovery.', state: 'rest', actions: [] }
];

function ctStateLabel(state) {
  return { complete: 'Completed', current: 'In progress', upcoming: 'Upcoming', locked: 'Locked', rest: 'Rest day', skipped: 'Skipped', unavailable: 'Unavailable' }[state] || 'Upcoming';
}

function ctState(state) {
  return '<span class="ct-state is-' + state + '">' + ctStateLabel(state) + '</span>';
}

function ctActionIcon(label) {
  if (label === 'View examples') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  if (label === 'Add post link') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07.07l2-2A5 5 0 0 0 12 4"/><path d="M14 11a5 5 0 0 0-7.07-.07l-2 2A5 5 0 0 0 12 20"/></svg>';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
}

function ctActions(d) {
  if (d.state === 'locked' || d.state === 'rest' || !d.actions || !d.actions.length) return '';
  return '<div class="ch-task-actions">' + d.actions.map(function(a) {
    var cls = a === 'View examples' ? 'secondary' : 'primary';
    return '<button class="ch-task-action ' + cls + '" type="button" onclick="showStudioActionToast(\'' + a + '\')">' + ctActionIcon(a) + a + '</button>';
  }).join('') + '</div>';
}

function ctDayNumber(d) { return d.day.replace('Day ', ''); }

function taskFocusMarkup(d) {
  return '<div class="ct-node-head"><b>' + d.day + ' · ' + d.title + '</b>' + ctState(d.state) + '</div>' +
    '<p class="ct-node-desc">' + d.desc + '</p>' +
    (d.promptLabel ? '<div class="ct-prompt"><strong>' + d.promptLabel + '</strong> ' + d.prompt + '</div>' : '') +
    ctActions(d);
}

function taskSampleTwo() {
  var total = taskDays.length;
  var cards = taskDays.map(function(d, i) {
    var flow = ct4Flow[i] || { phase: 'Task', state: d.state };
    var state = flow.state;
    var pct = ct4Pct[state] != null ? ct4Pct[state] : 0;
    return '<article class="ct2-card is-' + state + '" data-ct4-index="' + i + '" data-ct4-state="' + state + '" data-ct4-pct="' + pct + '">' +
        '<div class="ct2-top">' +
          '<div class="ct2-meta"><span class="ct2-day">Day ' + ctDayNumber(d) + ' · ' + d.dow + '</span><span class="ct2-phase">' + flow.phase + '</span>' + ct4State(state) + '</div>' +
          ct4CheckButton(state) +
        '</div>' +
        '<h3 class="ct2-card-title">' + d.title + '</h3>' +
        '<p class="ct2-card-desc">' + d.desc + '</p>' +
        (d.promptLabel ? '<div class="ct-prompt"><strong>' + d.promptLabel + '</strong> ' + d.prompt + '</div>' : '') +
        '<div class="ct2-foot"><span class="ct4-meter" aria-hidden="true"><span style="width:' + pct + '%"></span></span><span class="ct4-stepno">Step ' + (i + 1) + ' of ' + total + '</span></div>' +
        ctActions({ state: state, actions: d.actions }) +
      '</article>';
  }).join('');
  var calendar = '<div class="ct2-cal" aria-label="Programme days">' + taskDays.map(function(d, i) {
    var flow = ct4Flow[i] || { state: d.state };
    var state = flow.state;
    return '<button class="ct2-day is-' + state + '" type="button" aria-label="Day ' + ctDayNumber(d) + ', ' + d.dow + ', ' + ct4Label(state) + '" onclick="showStudioActionToast(\'Day ' + ctDayNumber(d) + ' · ' + d.title + '\')">' +
        '<span class="ct2-day-dow">' + d.dow + '</span>' +
        '<span class="ct2-day-num">' + (13 + i) + '</span>' +
        '<span class="ct2-day-task">' + d.title + '</span>' +
        '<span class="ct2-day-dot" aria-hidden="true"></span>' +
      '</button>';
  }).join('') + '</div>';
  return '<div class="ct ct2" data-od-id="welcome-2-task-board">' +
      '<header class="ct2-head">' +
        '<div><h2 class="ct2-title">15 Day Jumpstart</h2><p class="ct2-sub">Your whole plan at a glance</p></div>' +
      '</header>' +
      calendar +
      '<div class="ct2-grid">' + cards + '</div>' +
    '</div>';
}

function taskSampleThree() {
  var nodes = taskDays.map(function(d, i) {
    var expanded = i === taskFocusIndex;
    var mark = d.state === 'complete'
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
      : ctDayNumber(d);
    return '<li class="ct-node is-' + d.state + (expanded ? ' is-current' : '') + '">' +
        '<span class="ct-node-mark is-' + d.state + '">' + mark + '</span>' +
        '<div class="ct-node-body' + (expanded ? '' : ' is-pickable') + '"' + (expanded ? '' : ' role="button" tabindex="0" onclick="selectTaskDay(' + i + ')"') + '>' +
          (expanded ? taskFocusMarkup(d) : '<div class="ct-node-head"><b>' + d.day + ' · ' + d.title + '</b>' + ctState(d.state) + '</div><p class="ct-node-desc">' + (d.state === 'locked' ? 'Unlocks after Day 3' : d.desc) + '</p>') +
        '</div>' +
      '</li>';
  }).join('');
  var calendar = '<div class="ct-cal">' + taskDays.map(function(d, i) {
    var cls = 'ct-cal-day' + (i === taskFocusIndex ? ' is-active' : '') + (d.state === 'complete' ? ' is-done' : '') + (d.state === 'locked' ? ' is-locked' : '') + (d.state === 'rest' ? ' is-rest' : '');
    var fill = d.state === 'complete' ? 100 : 0;
    return '<button class="' + cls + '" type="button" onclick="selectTaskDay(' + i + ')">' +
        '<span class="ct-cal-dow">' + d.dow + '</span>' +
        '<span class="ct-cal-num">' + ctDayNumber(d) + '</span>' +
        '<span class="ct-cal-state">' + ctStateLabel(d.state) + '</span>' +
        '<span class="ct-cal-bar"><span style="width:' + fill + '%"></span></span>' +
      '</button>';
  }).join('') + '</div>';
  return '<div class="ct"><h2 class="ct-heading">15 Day Jumpstart</h2>' + calendar + '<ol class="ct-timeline">' + nodes + '</ol></div>';
}

function ct4Label(state) {
  return { complete: 'Completed', current: 'In progress', next: 'Up next', upcoming: 'Scheduled', locked: 'Locked', rest: 'Rest day', skipped: 'Skipped' }[state] || 'Scheduled';
}

function ct4State(state) {
  return '<span class="ct-state is-' + state + '">' + ct4Label(state) + '</span>';
}

var ct4Flow = [
  { phase: 'Warm-up', state: 'complete' },
  { phase: 'Focus', state: 'current' },
  { phase: 'Build', state: 'next' },
  { phase: 'Reflect', state: 'upcoming' },
  { phase: 'Recover', state: 'rest' }
];
var ct4Pct = { complete: 100, current: 55, next: 25, upcoming: 10, locked: 0, rest: 0 };
var ct4Selected = 0;

function ct4CheckButton(state) {
  var done = state === 'complete';
  return '<button class="ct4-check" type="button" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="Mark task as completed" onclick="ct4ToggleTask(this)">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>' +
    '</button>';
}

function ct4DoneCount() {
  var count = 0;
  taskDays.forEach(function(d, i) {
    var flow = ct4Flow[i] || {};
    if (flow.state === 'complete') count++;
  });
  return count;
}

function taskSampleFour() {
  var total = taskDays.length;
  var done = ct4DoneCount();
  var cards = taskDays.map(function(d, i) {
    var flow = ct4Flow[i] || { phase: 'Task', state: d.state };
    var state = flow.state;
    var pct = ct4Pct[state] != null ? ct4Pct[state] : 0;
    return '<li class="ct4-card is-' + state + (i === ct4Selected ? ' is-selected' : '') + '" data-ct4-index="' + i + '" data-ct4-state="' + state + '" data-ct4-pct="' + pct + '">' +
        '<div class="ct4-main">' +
          '<div class="ct4-meta"><span class="ct4-day">Day ' + ctDayNumber(d) + ' · ' + d.dow + '</span><span class="ct4-phase">' + flow.phase + '</span>' + ct4State(state) + '</div>' +
          '<h3 class="ct4-card-title">' + d.title + '</h3>' +
          '<p class="ct4-card-desc">' + d.desc + '</p>' +
          (d.promptLabel ? '<div class="ct-prompt"><strong>' + d.promptLabel + '</strong> ' + d.prompt + '</div>' : '') +
          '<div class="ct4-foot">' +
            '<span class="ct4-meter" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
            '<span class="ct4-stepno">Step ' + (i + 1) + ' of ' + total + '</span>' +
          '</div>' +
          ctActions({ state: state, actions: d.actions }) +
        '</div>' +
        ct4CheckButton(state) +
      '</li>';
  }).join('');
  var days = taskDays.map(function(d, i) {
    var flow = ct4Flow[i] || { state: d.state };
    var state = flow.state;
    var cls = 'ct4-cal-day is-' + state + (i === ct4Selected ? ' is-selected' : '');
    return '<button class="' + cls + '" type="button" data-ct4-index="' + i + '" data-ct4-state="' + state + '" aria-pressed="' + (i === ct4Selected ? 'true' : 'false') + '" aria-label="Day ' + ctDayNumber(d) + ', ' + d.dow + ', ' + ct4Label(state) + '" onclick="ct4SelectDay(' + i + ')">' +
        '<span class="ct4-cal-head"><span class="ct4-cal-badge">' + (13 + i) + '</span><span class="ct4-cal-dow">' + d.dow + '</span></span>' +
        '<span class="ct4-cal-task">' + d.title + '</span>' +
        '<span class="ct4-cal-label">' + ct4Label(state) + '</span>' +
      '</button>';
  }).join('');
  return '<div class="ct ct4" data-od-id="welcome-4-daily-tasks">' +
      '<header class="ct4-head">' +
        '<div><h2 class="ct4-title">15 Day Jumpstart</h2><p class="ct4-sub">Select a day to focus</p></div>' +
        '<div class="ct4-progress"><span class="ct4-progress-val" data-ct4-count>' + done + '/' + total + '</span><span class="ct4-progress-label">completed</span><span class="ct4-progress-bar"><span data-ct4-fill style="width:' + Math.round(done / total * 100) + '%"></span></span></div>' +
      '</header>' +
      '<div class="ct4-cal" role="tablist" aria-label="Programme days">' + days + '</div>' +
      '<ol class="ct4-list">' + cards + '</ol>' +
    '</div>';
}

function ct4UpdateProgress() {
  var cards = document.querySelectorAll('.ct4-card');
  if (!cards.length) return;
  var total = cards.length;
  var done = document.querySelectorAll('.ct4-card.is-complete').length;
  var val = document.querySelector('[data-ct4-count]');
  var fill = document.querySelector('[data-ct4-fill]');
  if (val) val.textContent = done + '/' + total;
  if (fill) fill.style.width = Math.round(done / total * 100) + '%';
}

function ct4SelectDay(index) {
  var days = document.querySelectorAll('.ct4-cal-day');
  if (!days.length || index < 0 || index >= days.length) return;
  ct4Selected = index;
  days.forEach(function(day, i) {
    var on = i === index;
    day.classList.toggle('is-selected', on);
    day.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.querySelectorAll('.ct4-card').forEach(function(card, i) {
    card.classList.toggle('is-selected', i === index);
  });
  var rail = document.querySelector('.ct4-cal');
  if (rail) rail.scrollTo({ left: days[index].offsetLeft - rail.offsetLeft, behavior: 'smooth' });
  var d = taskDays[index];
  if (d) showStudioActionToast('Day ' + ctDayNumber(d) + ' · ' + d.title);
}

function ct4MarkCalendar(index, done) {
  var day = document.querySelector('.ct4-cal-day[data-ct4-index="' + index + '"]');
  if (!day) return;
  var state = done ? 'complete' : (day.getAttribute('data-ct4-state') || 'upcoming');
  day.classList.remove('is-complete', 'is-current', 'is-next', 'is-upcoming', 'is-rest');
  day.classList.add('is-' + state);
  var label = day.querySelector('.ct4-cal-label');
  if (label) label.textContent = ct4Label(state);
}

function ct4ToggleTask(btn) {
  var card = btn.closest('.ct4-card, .ct2-card');
  if (!card) return;
  var done = btn.getAttribute('aria-pressed') !== 'true';
  var prev = card.getAttribute('data-ct4-state') || 'upcoming';
  var state = done ? 'complete' : prev;
  btn.setAttribute('aria-pressed', done ? 'true' : 'false');
  card.classList.remove('is-complete', 'is-current', 'is-next', 'is-upcoming', 'is-rest');
  card.classList.add('is-' + state);
  var pill = card.querySelector('.ct-state');
  if (pill) {
    pill.className = 'ct-state is-' + state;
    pill.textContent = ct4Label(state);
  }
  var fill = card.querySelector('.ct4-meter span');
  if (fill) fill.style.width = (done ? 100 : (parseFloat(card.getAttribute('data-ct4-pct')) || 0)) + '%';
  ct4MarkCalendar(card.getAttribute('data-ct4-index'), done);
  ct4UpdateProgress();
  showStudioActionToast(done ? 'Task marked complete' : 'Task reopened');
}

/* ─── Achievements samples (Welcome 2–4) ─── */
var achievementData = { weeksDone: 1, weeksTotal: 2, streak: 3, turnaround: 80, topPercent: 5 };
var achievementSampleState = { option: 1, mode: 'default', detail: 'first-stretch' };
var achFocusEl = null;

var achievementBadges = [
  { id: 'first-step', name: 'First Step', img: 'assets/badges/first-step.png', cat: 'Consistency', state: 'earned', condition: 'Complete your first daily task in a programme.', earned: '8 Oct 2025' },
  { id: 'warming-up', name: 'Warming Up', img: 'assets/badges/warming-up.png', cat: 'Consistency', state: 'earned', condition: 'Complete three daily tasks in a row.', earned: '10 Oct 2025' },
  { id: 'first-stretch', name: 'First Stretch', img: 'assets/badges/first-stretch.png', cat: 'Consistency', state: 'progress', condition: 'Complete seven daily tasks.', progress: 57, progressLabel: '4 of 7 tasks' },
  { id: 'back-for-more', name: 'Back For More', img: 'assets/badges/back-for-more.png', cat: 'Consistency', state: 'locked', condition: 'return to a programme after a missed day.' },
  { id: 'first-take', name: 'First Take', img: 'assets/badges/first-take.png', cat: 'Programme', state: 'earned', condition: 'Publish your first post inside a programme.', earned: '9 Oct 2025' },
  { id: 'full-set', name: 'Full Set', img: 'assets/badges/full-set.png', cat: 'Programme', state: 'progress', condition: 'Complete every task in the 15 Day Jumpstart.', progress: 20, progressLabel: '3 of 15 tasks' },
  { id: 'finisher', name: 'Finisher', img: 'assets/badges/finisher.png', cat: 'Programme', state: 'locked', condition: 'complete a full programme.' },
  { id: 'marketplace-launch', name: 'Marketplace Launch', cat: 'Programme', state: 'pending', condition: 'Publish your first template in the Marketplace.' },
  { id: 'first-100-fans', name: 'First 100 Fans', img: 'assets/badges/first-100-fans.png', cat: 'Growth', state: 'progress', condition: 'Reach 100 followers on a connected platform.', progress: 42, progressLabel: '42 of 100 followers' },
  { id: 'viral-moment', name: 'Viral Moment', img: 'assets/badges/viral-moment.png', cat: 'Growth', state: 'locked', condition: 'pass 10,000 views on a single post.' },
  { id: 'conversation-starter', name: 'Conversation Starter', img: 'assets/badges/conversation-starter.png', cat: 'Community', state: 'earned', condition: 'Reply to ten comments from your community.', earned: '11 Oct 2025' },
  { id: 'engaged', name: 'Engaged', img: 'assets/badges/engaged.png', cat: 'Community', state: 'progress', condition: 'Reply to fifty comments from your community.', progress: 30, progressLabel: '15 of 50 replies' },
  { id: 'bronze', name: 'Bronze', img: 'assets/badges/bronze.png', cat: 'Level progression', state: 'earned', condition: 'Reach level 5.', earned: '12 Oct 2025' },
  { id: 'silver', name: 'Silver', img: 'assets/badges/silver.png', cat: 'Level progression', state: 'progress', condition: 'Reach level 10.', progress: 60, progressLabel: 'Level 6 of 10' },
  { id: 'gold', name: 'Gold', img: 'assets/badges/gold.png', cat: 'Level progression', state: 'locked', condition: 'reach level 15.' }
];

function achBadge(id) {
  for (var i = 0; i < achievementBadges.length; i++) { if (achievementBadges[i].id === id) return achievementBadges[i]; }
  return null;
}
function achCats() { return ['Consistency', 'Programme', 'Growth', 'Community', 'Level progression']; }
function achEarnedCount() { return achievementBadges.filter(function(b) { return b.state === 'earned'; }).length; }
function achNextBadge() {
  return achievementBadges.filter(function(b) { return b.state === 'progress'; })[0] ||
    achievementBadges.filter(function(b) { return b.state === 'locked'; })[0] || null;
}
function achStateName(s) { return { earned: 'Earned', progress: 'In progress', locked: 'Locked', pending: 'Artwork pending' }[s] || ''; }

function achWeeksPct() {
  return Math.round(achievementData.weeksDone / achievementData.weeksTotal * 100);
}

function achBar(pct, green) {
  return '<span class="ach-bar' + (green ? ' is-green' : '') + '"><span style="width:' + pct + '%"></span></span>';
}

function achTile(b, showCat) {
  var meta = b.state === 'earned' ? 'Earned' : b.state === 'progress' ? b.progressLabel : b.state === 'locked' ? 'Locked' : 'Artwork pending';
  var art = b.img
    ? '<span class="bg-art"><img src="' + b.img + '" alt="" loading="lazy">' +
      (b.state === 'locked' ? '<span class="bg-lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>' : '') +
      '</span>'
    : '<span class="bg-pending">Artwork<br>pending</span>';
  return '<button class="bg-tile is-' + b.state + '" type="button" data-od-id="badge-' + b.id + '" aria-label="' + b.name + ' — ' + achStateName(b.state) + '" onclick="achBadgeClick(\'' + b.id + '\', this)">' +
      art +
      '<span class="bg-name">' + b.name + '</span>' +
      (showCat ? '<span class="bg-cat-tag">' + b.cat + '</span>' : '') +
      (b.state === 'progress' ? '<span class="bg-bar"><span style="width:' + b.progress + '%"></span></span>' : '') +
      '<span class="bg-meta">' + meta + '</span>' +
    '</button>';
}

function achStates() {
  var m = achievementSampleState.mode;
  return '<div class="ach-states" role="group" aria-label="Preview state">' + [['default', 'Default'], ['loading', 'Loading'], ['empty', 'Empty']].map(function(o) {
    return '<button class="' + (m === o[0] ? 'active' : '') + '" type="button" aria-pressed="' + (m === o[0] ? 'true' : 'false') + '" onclick="achSwitchMode(\'' + o[0] + '\')">' + o[1] + '</button>';
  }).join('') + '</div>';
}

function achSwitchMode(mode) {
  achievementSampleState.mode = mode;
  renderAchievementSample();
}

function achProgressCard() {
  var d = achievementData;
  return '<div class="ach-card ach-progress">' +
      '<div class="ach-progress-top"><span class="ach-label">Programme progress</span><span class="ach-value">' + d.weeksDone + '/' + d.weeksTotal + ' weeks</span></div>' +
      achBar(achWeeksPct(), true) +
      '<div class="ach-progress-top"><span class="ach-label">' + achEarnedCount() + ' of ' + achievementBadges.length + ' badges earned · ' + d.streak + ' day streak</span><span class="ach-chip">Top <b>' + d.topPercent + '%</b> of creators</span></div>' +
    '</div>';
}

function achHeader(sub) {
  return '<div class="ach-sect"><div><h3 class="ach-title">Achievements</h3><p class="ach-sub">' + sub + '</p></div>' + achStates() + '</div>';
}

function achProgressMain() {
  var d = achievementData;
  var segs = '';
  for (var w = 1; w <= Math.max(2, d.weeksTotal); w++) {
    segs += '<span class="' + (w <= d.weeksDone ? 'is-done' : '') + '"></span>';
  }
  return '<div class="ach-card ach-hero3">' +
      '<div class="ach-hero3-top">' +
        '<div>' +
          '<span class="bg-meta">Programme progress</span>' +
          '<div class="ach-hero3-fig">' +
            '<span class="ach-hero3-num">' + achWeeksPct() + '%</span>' +
            '<span class="ach-hero3-cap">Week ' + d.weeksDone + ' of ' + d.weeksTotal + ' complete</span>' +
          '</div>' +
        '</div>' +
        '<span class="ach-chip">' + achEarnedCount() + ' of ' + achievementBadges.length + ' badges earned</span>' +
      '</div>' +
      '<div class="ach-seg" role="img" aria-label="' + achWeeksPct() + '% of the programme complete">' + segs + '</div>' +
      '<div class="ach-hero3-foot">' +
        '<span class="ach-chip">' + d.streak + ' day streak</span>' +
        '<span class="ach-chip">Top <b>' + d.topPercent + '%</b> of creators</span>' +
        '<span class="ach-chip">' + d.turnaround + '% faster turnaround</span>' +
      '</div>' +
    '</div>';
}

function achNextHero(b) {
  if (!b) return '';
  return '<div class="ach-next">' +
      '<span class="ach-next-art"><img src="' + b.img + '" alt="" loading="lazy"></span>' +
      '<div class="ach-next-body">' +
        '<span class="bg-meta">Next badge · ' + b.cat + '</span>' +
        '<h4 class="ach-next-title">' + b.name + '</h4>' +
        '<p class="ach-detail-cond left">' + b.condition + '</p>' +
        achBar(b.progress) +
        '<span class="ach-label">' + b.progressLabel + '</span>' +
      '</div>' +
    '</div>';
}

function achCatBlock(cat) {
  var list = achievementBadges.filter(function(b) { return b.cat === cat; });
  if (!list.length) return '';
  var earned = list.filter(function(b) { return b.state === 'earned'; }).length;
  return '<section class="bg-cat">' +
      '<div class="bg-cat-head"><h4 class="bg-cat-title">' + cat + '</h4><span class="bg-cat-count">' + earned + '/' + list.length + ' earned</span></div>' +
      '<div class="bg-grid">' + list.map(achTile).join('') + '</div>' +
    '</section>';
}

function achCatCard(cat) {
  var list = achievementBadges.filter(function(b) { return b.cat === cat; });
  if (!list.length) return '';
  var earned = list.filter(function(b) { return b.state === 'earned'; }).length;
  return '<section class="ach-card bg-catcard">' +
      '<div class="bg-cat-head"><h4 class="bg-cat-title">' + cat + '</h4><span class="bg-cat-count">' + earned + '/' + list.length + '</span></div>' +
      '<div class="bg-grid sm">' + list.map(achTile).join('') + '</div>' +
    '</section>';
}

function achDetailMarkup(b) {
  if (!b) return '<p class="ach-detail-cond">Select a badge to see how it unlocks.</p>';
  var art = b.img
    ? '<span class="ach-detail-art"><img src="' + b.img + '" alt="" loading="lazy"></span>'
    : '<span class="bg-pending center">Artwork<br>pending</span>';
  var cond = b.state === 'locked' ? 'Unlocks when you ' + b.condition : b.state === 'pending' ? 'Artwork is still being produced. ' + b.condition : b.condition;
  return art +
      '<h4 class="ach-detail-name">' + b.name + '</h4>' +
      '<div class="ach-tagsrow"><span class="ach-chip">' + b.cat + '</span><span class="ach-chip">' + achStateName(b.state) + '</span></div>' +
      '<p class="ach-detail-cond">' + cond + '</p>' +
      (b.state === 'progress' ? achBar(b.progress) + '<span class="ach-label center">' + b.progressLabel + '</span>' : '') +
      (b.state === 'earned' ? '<div class="ach-detail-row"><span>Earned</span><b>' + b.earned + '</b></div>' : '') +
      (b.state === 'locked' ? '<div class="ach-detail-row"><span>Status</span><b>Not yet earned</b></div>' : '') +
      (b.state === 'pending' ? '<div class="ach-detail-row"><span>Status</span><b>Awaiting artwork</b></div>' : '');
}

function achDialog() {
  return '<div class="bg-dialog" id="bgDialog" role="dialog" aria-modal="true" aria-label="Badge details" onclick="if(event.target===this){achCloseBadge();}">' +
      '<div class="bg-dialog-card">' +
        '<button class="bg-dialog-close" type="button" aria-label="Close badge details" onclick="achCloseBadge()"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<div id="bgDialogBody"></div>' +
        '<button class="ach-btn" type="button" onclick="achCloseBadge()">Back to achievements</button>' +
        '<span class="ach-label">Journey badge collection · coming soon</span>' +
      '</div>' +
    '</div>';
}

function achBadgeClick(id, el) {
  achFocusEl = el || null;
  if (achievementSampleState.option === 4) { achSelectBadge(id, el); return; }
  var dlg = document.getElementById('bgDialog');
  var body = document.getElementById('bgDialogBody');
  if (!dlg || !body) return;
  body.innerHTML = achDetailMarkup(achBadge(id));
  dlg.classList.add('open');
  var close = dlg.querySelector('.bg-dialog-close');
  if (close) close.focus();
}

function achCloseBadge() {
  var dlg = document.getElementById('bgDialog');
  if (dlg) dlg.classList.remove('open');
  if (achFocusEl && achFocusEl.focus) achFocusEl.focus();
}

function achSelectBadge(id, el) {
  achievementSampleState.detail = id;
  var tiles = document.querySelectorAll('.bg-tile.is-selected');
  for (var i = 0; i < tiles.length; i++) tiles[i].classList.remove('is-selected');
  var tile = el || document.querySelector('[data-od-id="badge-' + id + '"]');
  if (tile) tile.classList.add('is-selected');
  var panel = document.getElementById('achDetail');
  if (panel) panel.innerHTML = achMainMarkup(achBadge(id));
}

function achLoading() {
  var skels = '';
  for (var i = 0; i < 10; i++) skels += '<span class="bg-skel"></span>';
  return '<div class="ach">' + achHeader('Loading badges…') +
      '<span class="bg-skel tall"></span>' +
      '<div class="bg-grid">' + skels + '</div>' +
    '</div>';
}

function achEmpty() {
  return '<div class="ach">' + achHeader('No badges earned yet') +
      '<div class="ach-empty">' +
        '<span class="bg-empty-art"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5"/></svg></span>' +
        '<h4 class="ach-next-title">Your first badge is one task away</h4>' +
        '<p class="ach-detail-cond">Complete your first daily task to unlock <b>First Step</b>. Earned badges appear here with the date you earned them.</p>' +
        '<button class="ach-btn" type="button" onclick="showStudioActionToast(\'Opening daily tasks\')">Go to daily tasks</button>' +
      '</div>' +
    '</div>';
}

function achStripIcon(name) {
  var paths = {
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    award: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5Z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>'
  }[name] || '';
  return '<span class="ach-strip-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg></span>';
}

function achStatsStrip() {
  var d = achievementData;
  return '<div class="ach-card ach-strip">' +
      '<div class="ach-strip-row">' +
        '<div class="ach-strip-item">' + achStripIcon('check') + '<span class="ach-label">Weeks completed</span><span class="ach-value">' + d.weeksDone + '/' + d.weeksTotal + '</span></div>' +
        '<div class="ach-strip-item">' + achStripIcon('award') + '<span class="ach-label">Badges earned</span><span class="ach-value">' + achEarnedCount() + '/' + achievementBadges.length + '</span></div>' +
        '<div class="ach-strip-item">' + achStripIcon('flame') + '<span class="ach-label">Current streak</span><span class="ach-value">' + d.streak + ' days</span></div>' +
        '<div class="ach-strip-item">' + achStripIcon('star') + '<span class="ach-label">Creator rank</span><span class="ach-value">Top ' + d.topPercent + '%</span></div>' +
      '</div>' +
      '<div class="ach-strip-foot"><span class="ach-label">Programme progress</span><span class="ach-label">' + achWeeksPct() + '%</span></div>' +
      achBar(achWeeksPct(), true) +
    '</div>';
}

function achFilterBar() {
  var keys = [['all', 'All'], ['earned', 'Earned'], ['progress', 'In progress'], ['locked', 'Locked'], ['pending', 'Pending']];
  return '<div class="ach-filters" role="group" aria-label="Filter badges by state">' + keys.map(function(k) {
    var n = k[0] === 'all' ? achievementBadges.length : achievementBadges.filter(function(b) { return b.state === k[0]; }).length;
    return '<button class="ach-filter' + (k[0] === 'all' ? ' active' : '') + '" type="button" aria-pressed="' + (k[0] === 'all' ? 'true' : 'false') + '" onclick="achFilter(\'' + k[0] + '\', this)">' + k[1] + ' <b>' + n + '</b></button>';
  }).join('') + '</div>';
}

function achFilter(key, btn) {
  var wall = document.getElementById('achWall');
  if (!wall) return;
  wall.className = 'bg-grid bg-wall' + (key === 'all' ? '' : ' filter-' + key);
  var bar = btn ? btn.parentNode : document.querySelector('.ach-filters');
  if (!bar) return;
  bar.querySelectorAll('.ach-filter').forEach(function(f) {
    var on = f === btn;
    f.classList.toggle('active', on);
    f.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function achievementSampleTwo(mode) {
  if (mode === 'loading') return achLoading();
  if (mode === 'empty') return achEmpty();
  var order = { earned: 0, progress: 1, locked: 2, pending: 3 };
  var list = achievementBadges.slice().sort(function(a, b) { return order[a.state] - order[b.state]; });
  return '<div class="ach" data-od-id="achievements-sample-2">' +
      achHeader('Every badge, ordered by what is closest to unlock') +
      achStatsStrip() +
      '<h4 class="bg-secttitle">Badges</h4>' +
      achFilterBar() +
      '<div class="bg-grid bg-wall" id="achWall">' + list.map(function(b) { return achTile(b, true); }).join('') + '</div>' +
      achDialog() +
    '</div>';
}

function achievementSampleThree(mode) {
  if (mode === 'loading') return achLoading();
  if (mode === 'empty') return achEmpty();
  return '<div class="ach" data-od-id="achievements-sample-3">' +
      achHeader('Every badge, grouped by track') +
      achProgressMain() +
      achNextHero(achNextBadge()) +
      '<div class="bg-catgrid">' + achCats().map(achCatCard).join('') + '</div>' +
      achDialog() +
    '</div>';
}

function achMainMarkup(b) {
  if (!b) return '<p class="ach-detail-cond">Pick a badge below to see how it unlocks.</p>';
  var art = b.img
    ? '<span class="ach-main-art"><img src="' + b.img + '" alt="" loading="lazy"></span>'
    : '<span class="bg-pending center">Artwork<br>pending</span>';
  var cond = b.state === 'locked' ? 'Unlocks when you ' + b.condition : b.state === 'pending' ? 'Artwork is still being produced. ' + b.condition : b.condition;
  return art +
      '<div class="ach-main-body">' +
        '<span class="bg-meta">' + b.cat + '</span>' +
        '<h4 class="ach-main-name">' + b.name + '</h4>' +
        '<div class="ach-tagsrow left">' +
          '<span class="ach-chip">' + achStateName(b.state) + '</span>' +
          (b.earned ? '<span class="ach-chip">Earned ' + b.earned + '</span>' : '') +
          (b.progressLabel ? '<span class="ach-chip">' + b.progressLabel + '</span>' : '') +
        '</div>' +
        '<p class="ach-detail-cond left">' + cond + '</p>' +
        (b.state === 'progress' ? achBar(b.progress) : '') +
      '</div>';
}

function achievementSampleFour(mode) {
  if (mode === 'loading') return achLoading();
  if (mode === 'empty') return achEmpty();
  var sel = achBadge(achievementSampleState.detail) || achNextBadge();
  return '<div class="ach" data-od-id="achievements-sample-4">' +
      achHeader('Pick a badge to see how it unlocks') +
      '<section class="ach-main" id="achDetail" aria-live="polite" aria-label="Selected badge">' + achMainMarkup(sel) + '</section>' +
      achProgressCard() +
      '<div class="ach-lib">' + achCats().map(achCatBlock).join('') + '</div>' +
    '</div>';
}

function renderAchievementSample() {
  var host = document.getElementById('achievementsSampleHost');
  var def = document.getElementById('achievementsDefault');
  if (!host || !def) return;
  var opt = achievementSampleState.option;
  var mode = achievementSampleState.mode;
  def.style.display = opt === 1 ? '' : 'none';
  host.innerHTML = opt === 2 ? achievementSampleTwo(mode) : opt === 3 ? achievementSampleThree(mode) : opt === 4 ? achievementSampleFour(mode) : '';
  if (opt === 4) {
    var tile = document.querySelector('[data-od-id="badge-' + achievementSampleState.detail + '"]');
    if (tile) tile.classList.add('is-selected');
  }
}

function switchAchievementSample(option, button) {
  achievementSampleState.option = option;
  var group = button ? button.closest('.ch-tags') : null;
  if (group) {
    group.querySelectorAll('.ch-tag').forEach(function(tag) {
      var selected = tag === button;
      tag.classList.toggle('active', selected);
      tag.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }
  renderAchievementSample();
}

function selectTaskDay(index) {
  taskFocusIndex = index;
  renderTaskSample(taskSampleState.option);
  showStudioActionToast(taskDays[index].day + ' selected');
}

function renderTaskSample(option) {
  var host = document.getElementById('taskSampleHost');
  var panel = document.getElementById('tabTasks');
  if (!host || !panel) return;
  panel.classList.toggle('is-sample', option !== 1);
  host.innerHTML = option === 2 ? taskSampleTwo() : option === 3 ? taskSampleThree() : option === 4 ? taskSampleFour() : '';
}

function switchTaskSample(option, button) {
  taskSampleState.option = option;
  var group = button ? button.closest('.ch-tags') : null;
  if (group) {
    group.querySelectorAll('.ch-tag').forEach(function(tag) {
      var selected = tag === button;
      tag.classList.toggle('active', selected);
      tag.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }
  renderTaskSample(option);
}

var programmeSampleMeta = {
  jumpstart: {
    days: 15,
    cadence: 'Daily · 15–20 min',
    expectations: ['One short task a day', 'About 15–20 minutes each day', 'A reflection check-in after each task'],
    rewards: ['Streak protection', 'Jumpstart badge', '500 XP'],
    video: { available: true, label: 'Founder welcome', length: '1:04', poster: 'mrv7jw0u-15_day_jumpstart_cover.png' }
  },
  foundation: {
    days: 30,
    cadence: '4 sessions a week · 25–30 min',
    expectations: ['Four focused sessions a week', 'About 25–30 minutes a session', 'A weekly progress reflection'],
    rewards: ['Foundation badge', 'Audience blueprint', '1,200 XP'],
    video: { available: true, label: 'Programme walkthrough', length: '1:32', poster: 'mrv834ik-30_days_foundation.png' }
  },
  growth: {
    days: 30,
    cadence: 'Weekly · 30–40 min',
    expectations: ['One deep session a week', 'About 30–40 minutes a session', 'A monthly growth review'],
    rewards: ['Growth badge', 'Reach playbook', '2,000 XP'],
    video: { available: false }
  }
};

var programmeSampleState = { option: 1, starting: false };

function getSampleProgrammeKey() {
  try { return localStorage.getItem('contentual-sample-programme') || 'jumpstart'; } catch (error) { return 'jumpstart'; }
}

function getSampleProgramme() {
  var key = getSampleProgrammeKey();
  var base = programmeDetails[key] || programmeDetails.jumpstart;
  var meta = programmeSampleMeta[key] || {};
  return {
    id: key,
    title: base.title,
    tagline: base.tagline,
    cover: base.cover,
    chips: base.chips || [],
    weeks: base.weeks || [],
    outcomes: base.outcomes || [],
    includes: base.includes || [],
    cadence: meta.cadence || '',
    days: meta.days || 0,
    expectations: meta.expectations || [],
    rewards: meta.rewards || [],
    video: meta.video || null
  };
}

function sampleProgrammeJoined() {
  try { return localStorage.getItem('contentual-sample-joined-' + getSampleProgrammeKey()) === '1'; } catch (error) { return false; }
}

function sampleChips(p) {
  var chips = (p.chips || []).map(function(c) { return c[1]; });
  if (p.cadence) chips.push(p.cadence);
  return chips.map(function(t) {
    return '<span class="pg-chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' + t + '</span>';
  }).join('');
}

function sampleCta() {
  if (sampleProgrammeJoined()) {
    return '<span class="pg-joined"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" width="13" height="13" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>Joined</span>' +
      '<button class="pg-primary" type="button" onclick="openDashboardTask()">Continue programme<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>';
  }
  return '<button class="pg-primary" type="button" onclick="startSampleProgramme(this)" aria-busy="false"><span class="pg-spinner" aria-hidden="true"></span><span class="pg-cta-label">Start programme</span></button>';
}

function sampleSupport() {
  return '<button class="pg-secondary" type="button" onclick="openDashboardTask()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>See daily tasks</button>';
}

function sampleNote(p) {
  if (sampleProgrammeJoined()) return 'Day 1 of ' + (p.days || 0) + ' · just started';
  return 'Starts today · your progress saves automatically.';
}

function sampleProgress(p) {
  if (!sampleProgrammeJoined()) return '';
  var total = p.days || 0;
  var pct = total ? Math.round(1 / total * 100) : 0;
  return '<div class="pg-progress"><div class="pg-progress-track"><span style="width:' + pct + '%"></span></div><div class="pg-progress-meta"><span>Day 1 of ' + total + '</span><span>Just started</span></div></div>';
}

function sampleNoteBlock(p) {
  return '<p class="pg-note">' + sampleNote(p) + '</p>' + sampleProgress(p);
}

function sampleJoinedNote(p) {
  if (!sampleProgrammeJoined()) return '';
  return sampleNoteBlock(p);
}

function sampleMedia(p, cls) {
  if (!p.cover) return '<div class="pg-media ' + cls + ' pg-media--fallback"><span class="pg-media-title">' + p.title + '</span></div>';
  return '<div class="pg-media ' + cls + '"><img src="' + p.cover + '" alt="" onerror="this.parentNode.classList.add(\'pg-media--fallback\');this.remove();"><span class="pg-media-title">' + p.title + '</span></div>';
}

function sampleSteps(p) {
  var weeks = p.weeks || [];
  if (!weeks.length) return '<li class="pg-step"><span class="pg-step-dot"></span><span class="pg-muted">The weekly breakdown for this programme is being finalised.</span></li>';
  return weeks.map(function(w) {
    return '<li class="pg-step"><span class="pg-step-dot"></span><strong>' + w.label + '</strong><span>' + w.title + '</span></li>';
  }).join('');
}

function sampleExpectations(p) {
  var list = p.expectations || [];
  if (!list.length) return '<div class="pg-item"><span class="pg-item-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" width="12" height="12" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span><span>Expectations for this programme are being finalised.</span></div>';
  return list.map(function(t) {
    return '<div class="pg-item"><span class="pg-item-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" width="12" height="12" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span><span>' + t + '</span></div>';
  }).join('');
}

function sampleRewards(p) {
  return '<div class="pg-badges">' +
    '<img src="assets/badges/first-100-fans.png" alt="First 100 Fans badge" width="64" height="64">' +
    '<img src="assets/badges/the-thousand-club.png" alt="The Thousand Club badge" width="64" height="64">' +
    '<img src="assets/badges/bronze.png" alt="Bronze badge" width="64" height="64">' +
  '</div>';
}

function sampleVideo(p) {
  if (!p.video || p.video.available === false) return '';
  var label = (p.video.label || 'Intro video') + (p.video.length ? ' · ' + p.video.length : '');
  return '<div class="pg-video" style="background-image:url(\'' + (p.video.poster || p.cover || '') + '\')">' +
    '<button class="pg-video-play" type="button" aria-label="Play ' + label + '" onclick="showStudioActionToast(\'Playing ' + label + '\')"><svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>' +
    '<span class="pg-video-label">' + label + '</span></div>';
}

function sampleFacts(p) {
  var byLabel = {};
  (p.chips || []).forEach(function(c) { byLabel[String(c[0]).toLowerCase()] = c[1]; });
  var facts = [
    ['Duration', byLabel['duration'] || ''],
    ['Cadence', p.cadence || ''],
    ['Focus', byLabel['focus'] || ''],
    ['Level', byLabel['difficulty'] || '']
  ].filter(function(f) { return f[1]; });
  return '<div class="pg-facts">' + facts.map(function(f) {
    return '<div class="pg-fact"><span class="pg-fact-label">' + f[0] + '</span><span class="pg-fact-value">' + f[1] + '</span></div>';
  }).join('') + '</div>';
}

function sampleCard(title, inner, cls) {
  return '<section class="pg-card ' + (cls || '') + '"><h3>' + title + '</h3>' + inner + '</section>';
}

function programSampleTwo(p) {
  var video = sampleVideo(p);
  return '<div class="pg pg-1">' +
      '<div class="pg-1-grid">' + sampleMedia(p, 'pg-1-media') +
        '<div class="pg-1-body"><div class="pg-eyebrow">Your matched programme</div><h2 class="pg-title">' + p.title + '</h2><p class="pg-sub">' + p.tagline + '</p><div class="pg-actions">' + sampleCta() + sampleSupport() + '</div>' + sampleNoteBlock(p) + '<div class="pg-1-tags">' + sampleFactsInline(p) + '</div></div>' +
      '</div>' +
      '<div class="pg-detail-grid">' +
        sampleCard('How the programme works', '<ol class="pg-steps">' + sampleSteps(p) + '</ol>') +
        sampleCard('What to expect', '<div class="pg-items">' + sampleExpectations(p) + '</div>') +
        sampleCard('Rewards', sampleRewards(p)) +
      '</div>' +
      (video ? '<div class="pg-video-row">' + sampleCard('Intro video', video, 'pg-mini-full') + '</div>' : '') +
    '</div>';
}

function sampleVideoIcon(p) {
  if (!p.video || p.video.available === false) return '<p class="pg-muted">Intro video coming soon.</p>';
  return '<div class="pg-video pg-video--bare"><button class="pg-video-play" type="button" aria-label="Watch the intro video" onclick="showStudioActionToast(\'Playing intro video\')"><svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button><span class="pg-watch">Watch video</span></div>';
}

function programSampleThree(p) {
  var media = sampleVideoIcon(p);
  return '<div class="pg pg-2">' +
      '<div class="pg-2-hero">' + (p.cover ? '<img src="' + p.cover + '" alt="">' : '') + '<div class="pg-2-scrim"></div>' +
        '<div class="pg-2-hero-inner">' +
          '<div class="pg-2-body"><div class="pg-eyebrow">Your matched programme</div><h2 class="pg-title">' + p.title + '</h2><p class="pg-sub">' + p.tagline + '</p><div class="pg-actions">' + sampleCta() + sampleSupport() + '</div>' + sampleNoteBlock(p) + '<div class="pg-2-facts">' + sampleFactsInline(p) + '</div></div>' +
          '<div class="pg-2-media">' + media + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pg-2-grid pg-2-grid--2">' +
        sampleCard('What to expect', '<div class="pg-items">' + sampleExpectations(p) + '</div>') +
        sampleCard('How the programme works', '<ol class="pg-steps">' + sampleSteps(p) + '</ol>') +
      '</div>' +
      sampleCard('Rewards', sampleRewards(p), 'pg-2-full') +
    '</div>';
}

function sampleFactsInline(p) {
  var byLabel = {};
  (p.chips || []).forEach(function(c) { byLabel[String(c[0]).toLowerCase()] = c[1]; });
  var facts = [
    ['Duration', byLabel['duration'] || ''],
    ['Cadence', p.cadence || ''],
    ['Focus', byLabel['focus'] || ''],
    ['Level', byLabel['difficulty'] || '']
  ].filter(function(f) { return f[1]; });
  return '<div class="pg-4-facts">' + facts.map(function(f) {
    return '<span class="pg-tag">' + f[1] + '</span>';
  }).join('') + '</div>';
}

function sampleMiniSteps(p) {
  var weeks = p.weeks || [];
  if (!weeks.length) return '<li><span class="pg-stepper-num">–</span><div class="pg-stepper-copy"><span class="pg-muted">The weekly breakdown is being finalised.</span></div></li>';
  return weeks.map(function(w, i) {
    return '<li><span class="pg-stepper-num">' + (i + 1) + '</span><div class="pg-stepper-copy"><b>' + w.label + '</b><span>' + w.title + '</span></div></li>';
  }).join('');
}

function sampleMiniList(p) {
  var list = p.expectations || [];
  var check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  if (!list.length) return '<li><span class="pg-expect-icon">' + check + '</span><span>Expectations for this programme are being finalised.</span></li>';
  return list.map(function(t) {
    return '<li><span class="pg-expect-icon">' + check + '</span><span>' + t + '</span></li>';
  }).join('');
}

function sampleMiniRewards(p) {
  if (!p.rewards || !p.rewards.length) return '<p class="pg-muted">Rewards will be added soon.</p>';
  return '<div class="pg-mini-rewards">' + p.rewards.map(function(r) { return '<span>' + r + '</span>'; }).join('') + '</div>';
}

function sampleMiniVideo(p) {
  if (!p.video || p.video.available === false) return '<p class="pg-muted">Intro video coming soon.</p>';
  var label = p.video.label || 'Intro video';
  return '<div class="pg-mini-video" style="background-image:url(\'' + (p.video.poster || p.cover || '') + '\')">' +
    '<button class="pg-video-play" type="button" aria-label="Play ' + label + '" onclick="showStudioActionToast(\'Playing ' + label + '\')"><svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>' +
    '<span class="pg-video-label">' + label + '</span></div>';
}

function programSampleFour(p) {
  return '<div class="pg pg-4">' +
      '<article class="pg-maincard">' +
        '<div class="pg-maincard-top">' +
          sampleMedia(p, 'pg-maincard-cover') +
          '<div class="pg-4-head">' +
            '<div class="pg-eyebrow">Your matched programme</div>' +
            '<h2 class="pg-4-title">' + p.title + '</h2>' +
            '<p class="pg-sub">' + p.tagline + '</p>' +
            sampleFactsInline(p) +
            '<div class="pg-actions">' + sampleCta() + '</div>' +
            sampleJoinedNote(p) +
          '</div>' +
        '</div>' +
      '</article>' +
      '<div class="pg-maincard-grid">' +
        sampleCard('How the programme works', '<ol class="pg-stepper">' + sampleMiniSteps(p) + '</ol>') +
        sampleCard('What to expect', '<div class="pg-items">' + sampleExpectations(p) + '</div>') +
        sampleCard('Intro video', sampleVideo(p) || '<p class="pg-muted">Intro video coming soon.</p>') +
        sampleCard('Rewards', sampleRewards(p)) +
      '</div>' +
    '</div>';
}

function renderProgramSample(option) {
  var host = document.getElementById('programSampleHost');
  var overview = document.getElementById('tabOverview');
  if (!host || !overview) return;
  if (option === 1) { overview.classList.remove('is-sample'); host.innerHTML = ''; return; }
  overview.classList.add('is-sample');
  var p = getSampleProgramme();
  host.innerHTML = option === 3 ? programSampleThree(p) : option === 4 ? programSampleFour(p) : programSampleTwo(p);
}

function switchProgramSample(option, button) {
  programmeSampleState.option = option;
  var group = button ? button.closest('.ch-tags') : null;
  if (group) {
    group.querySelectorAll('.ch-tag').forEach(function(tag) {
      var selected = tag === button;
      tag.classList.toggle('active', selected);
      tag.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }
  if (option !== 1) {
    var host = document.getElementById('programSampleHost');
    var overview = document.getElementById('tabOverview');
    if (host && overview) {
      overview.classList.add('is-sample');
      host.innerHTML = '<div class="pg-skeleton" aria-hidden="true"><div class="pg-sk-hero"></div><div class="pg-sk-row"><div></div><div></div><div></div></div></div>';
      window.setTimeout(function() { renderProgramSample(option); }, 220);
    }
  } else {
    renderProgramSample(option);
  }
}

function sampleStartShouldFail() {
  try { return localStorage.getItem('contentual-sample-fail') === '1'; } catch (error) { return false; }
}

function clearSampleError(button) {
  var scope = button ? button.closest('.pg') : null;
  if (!scope) return;
  var existing = scope.querySelector('.pg-error');
  if (existing) existing.remove();
}

function showSampleError(button, message) {
  var actions = button ? button.closest('.pg-actions') : null;
  if (!actions || !actions.parentNode) return;
  var error = document.createElement('p');
  error.className = 'pg-error';
  error.setAttribute('role', 'alert');
  error.textContent = message;
  actions.parentNode.insertBefore(error, actions.nextSibling);
}

function resetSampleCta(button) {
  if (!button) return;
  button.disabled = false;
  button.classList.remove('is-loading');
  button.setAttribute('aria-busy', 'false');
  var label = button.querySelector('.pg-cta-label');
  if (label) label.textContent = 'Start programme';
}

function startSampleProgramme(button) {
  if (!button || programmeSampleState.starting || sampleProgrammeJoined()) return;
  clearSampleError(button);
  programmeSampleState.starting = true;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.classList.add('is-loading');
  var label = button.querySelector('.pg-cta-label');
  if (label) label.textContent = 'Starting…';
  window.setTimeout(function() {
    programmeSampleState.starting = false;
    if (sampleStartShouldFail()) {
      resetSampleCta(button);
      showSampleError(button, 'We couldn\'t start this programme. Nothing was changed — please try again.');
      return;
    }
    try { localStorage.setItem('contentual-sample-joined-' + getSampleProgrammeKey(), '1'); } catch (error) { /* Preview remains usable without storage. */ }
    renderProgramSample(programmeSampleState.option);
    showStudioActionToast(getSampleProgramme().title + ' started');
  }, 900);
}

/* Direct preview routes keep all four client-review concept groups easy to reach. */
(function openReviewRoute() {
  var route = window.location.hash;
  if (!['#first-use', '#programs-overview', '#programs-tasks', '#programs-achievements'].includes(route)) return;
  ['landingScreen', 'loginWrapper', 'signupWrapper', 'onboardContainer'].forEach(function(id) {
    var element = document.getElementById(id);
    if (element) element.style.display = 'none';
  });
  document.getElementById('appLayout').style.display = 'flex';
  hideAppScreens();
  document.querySelectorAll('.nav-item').forEach(function(item) { item.classList.remove('active'); });
  if (route === '#first-use') {
    document.getElementById('screenHome').classList.add('active');
    document.querySelector('[data-od-id="nav-home"]').classList.add('active');
    syncMobileNav('home');
    return;
  }
  document.getElementById('challengePage').classList.add('active');
  document.querySelector('[data-od-id="nav-challenge"]').classList.add('active');
  syncMobileNav('programs');
  var tab = route === '#programs-tasks' ? 'tasks' : route === '#programs-achievements' ? 'achievements' : 'overview';
  var button = document.querySelector('#challengePage .ch-tab[onclick*="' + tab + '"]');
  if (button) switchPlatformTab(tab, button);
})();

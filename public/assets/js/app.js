import { icon, SERVICES, SERVICE_GROUPS, SERVICE_TO_MODULE } from './icons.js';
import { MODS, SUBS } from './registry.js';

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

const actionBtn = (label, attrs, outline = false) =>
  `<button class="btn${outline ? ' outline' : ''}" ${attrs}>${label}</button>`;

const note = (text) => `<p class="note">${text}</p>`;

const field = (id, label, type = 'text') =>
  `<div class="demo-row"><label for="${id}">${label}<input id="${id}" type="${type}" autocomplete="off" placeholder="Sample only"></label></div>`;

let dhikrCount = 0;
const prayers = Array(5).fill(false);
const state = {
  tawaf: 0,
  sai: 0,
  ramy: [0, 0, 0],
  goal: 10,
  minutes: 0,
  known: [false, false, false, false],
  duas: [false, false],
  prep: Array(6).fill(false),
  ledger: [
    ['Person A', 'receive', 1000],
    ['Person B', 'pay', 2500],
  ],
  quiz: -1,
  sharing: false,
  lesson: false,
};

let currentModule = 0;

function applyStudioSettings() {
  const site = document.getElementById('site');
  const device = document.getElementById('device').value;
  const motion = document.getElementById('motion').value;
  const theme = document.getElementById('theme').value;
  site.className = `site ${device} ${motion} ${theme}`;
}

function toggleSearch(force) {
  const searchEl = document.getElementById('search');
  const open = typeof force === 'boolean' ? force : !searchEl.classList.contains('open');
  searchEl.classList.toggle('open', open);
  document.getElementById('searchButton').setAttribute('aria-expanded', String(open));
  if (open) {
    document.getElementById('query').focus();
  }
}

function renderSearchResults() {
  const query = document.getElementById('query').value.toLowerCase();
  const matches = Object.entries(SERVICES).filter(([, info]) =>
    info.join(' ').toLowerCase().includes(query)
  );
  document.getElementById('results').innerHTML =
    matches
      .map(([key, info]) => `<button data-service="${key}">${escapeHtml(info[0])}</button>`)
      .join('') || '<p>No matching service.</p>';
}

function openBox(title, bodyHtml) {
  const dialog = document.getElementById('modal');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHtml;
  if (!dialog.open) {
    dialog.showModal();
  }
}

function openPlainService(key) {
  const service = SERVICES[key];
  if (!service) return;
  let body = `<p>${escapeHtml(service[1])}</p><p class="note">Service entry preview only. Full module design and integration are pending.</p>`;
  if (key === 'about') {
    body =
      '<p>Free access. Zero commercial ads. Voluntary support. Reviewed Islamic content. Consent-based privacy and accountable humanitarian service.</p>' +
      '<p class="note">This is an independent project concept; legal registration, content rights and brand clearance are pending.</p>';
  }
  openBox(service[0], body);
}

function openService(key) {
  if (SERVICE_TO_MODULE[key]) {
    modulePage(SERVICE_TO_MODULE[key]);
  } else {
    openPlainService(key);
  }
}

function renderChecklist(items, arr, stateKey) {
  return items
    .map(
      (label, index) =>
        `<label style="display:block;padding:8px"><input type="checkbox" data-check="${stateKey}" data-index="${index}" ${arr[index] ? 'checked' : ''}> ${escapeHtml(label)}</label>`
    )
    .join('');
}

function renderCounterPanel(key, title) {
  const direction =
    key === 'sai'
      ? `<p>${state.sai === 7 ? 'Record complete' : state.sai % 2 ? 'Marwah → Safa' : 'Safa → Marwah'}</p>`
      : '';
  return (
    `<div class="panel"><h3>${title}</h3><div class="counter">${state[key]} / 7</div>${direction}` +
    `<div class="actions">` +
    actionBtn('Count +1', `data-action="hajj-inc" data-key="${key}"`) +
    actionBtn('Undo', `data-action="hajj-dec" data-key="${key}"`) +
    actionBtn('Reset', `data-action="hajj-reset" data-key="${key}"`) +
    `</div></div>`
  );
}

function renderModuleSpecial(n) {
  if (n === 1) {
    return actionBtn('Return to homepage', 'data-action="return-home"');
  }

  if (n === 2 || n === 81) {
    const goalOptions = [2, 5, 10, 15, 30, 60]
      .map((g) => `<option ${state.goal === g ? 'selected' : ''}>${g}</option>`)
      .join('');
    return (
      `<div class="verse"><div class="ar">قُلْ هُوَ اللَّهُ أَحَدٌ</div><p>Al-Ikhlas 112:1 · sample reader</p></div>` +
      renderChecklist(
        ['Ayah 1 memorized', 'Ayah 2 memorized', 'Ayah 3 memorized', 'Ayah 4 memorized'],
        state.known,
        'known'
      ) +
      `<div class="panel"><h3>My Quran Journey</h3>` +
      `<label>Daily goal <select data-change="quran-goal" data-module="${n}">${goalOptions}</select> minutes</label>` +
      `<div class="counter">${state.minutes} / ${state.goal}</div>` +
      actionBtn('Add sample 2 minutes', `data-action="add-minutes" data-module="${n}"`) +
      note('Sample reading log; actual recitation is not detected.') +
      `</div>`
    );
  }

  if (n === 6) {
    const prayerChecks = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
      .map(
        (name, index) =>
          `<label style="display:block;padding:9px"><input type="checkbox" data-prayer="${index}" ${prayers[index] ? 'checked' : ''}> ${name}</label>`
      )
      .join('');
    return (
      `<h3>Prayer confirmation</h3>${prayerChecks}` +
      `<label>Repeat reminder <select><option>5 min</option><option>10 min</option><option>15 min</option></select></label>` +
      note('No actual alarms scheduled.')
    );
  }

  if (n === 23) {
    return (
      `<div class="verse"><div class="ar">سُبْحَانَ اللَّهِ</div><div class="counter">${dhikrCount}</div>` +
      actionBtn('Count +1', 'data-action="dhikr-inc"') +
      ' ' +
      actionBtn('Undo', 'data-action="dhikr-dec"') +
      ' ' +
      actionBtn('Reset', 'data-action="dhikr-reset"') +
      `</div><p>Prayers: ${prayers.filter(Boolean).length}/5 · Reading: ${state.minutes} min</p>` +
      note('Private recorded activity, not a reward score.')
    );
  }

  if (n === 7) {
    return (
      `<div class="panel"><div class="ar">رَبِّ زِدْنِي عِلْمًا</div><p>Quran 20:114 · excerpt</p>` +
      renderChecklist(['Mark as memorized'], state.duas, 'duas') +
      `</div>`
    );
  }

  if (n === 12) {
    const ramyRows = state.ramy
      .map(
        (value, index) =>
          `<div class="demo-row">Jamarat ${index + 1}: ${value}/7 ` +
          actionBtn('+1', `data-action="ramy-inc" data-index="${index}"`) +
          ' ' +
          actionBtn('Undo', `data-action="ramy-dec" data-index="${index}"`) +
          `</div>`
      )
      .join('');
    return (
      `<h3>Pilgrim Mode</h3><div class="verse"><div class="ar">لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ</div></div>` +
      renderCounterPanel('tawaf', 'Tawaf') +
      renderCounterPanel('sai', 'Sa’i') +
      `<div class="panel"><h3>Ramy · sample Tashriq day</h3>${ramyRows}</div>` +
      `<h3>Preparation</h3>` +
      renderChecklist(
        ['Passport', 'Visa / permit', 'Hotel', 'Ihram clothing', 'Health preparation', 'Emergency contacts'],
        state.prep,
        'prep'
      ) +
      note('Manual counts only; not proof of ritual validity. No GPS or official permit integration.')
    );
  }

  if ([14, 51, 52, 53].includes(n)) {
    const quizBtns = ['Al-Fatihah', 'Ta-Ha', 'Al-Ikhlas']
      .map(
        (label, index) =>
          `<button class="btn outline" data-action="quiz-answer" data-index="${index}" data-module="${n}">${label}</button> `
      )
      .join('');
    const quizFeedback =
      state.quiz < 0 ? '' : note(state.quiz === 1 ? 'Correct.' : 'Review the lesson and try again.');
    return (
      `<h3>Daily lesson · seeking knowledge</h3><div class="ar">رَبِّ زِدْنِي عِلْمًا</div><p>Quran 20:114</p>` +
      actionBtn(
        state.lesson ? 'Lesson completed' : 'Complete lesson',
        `data-action="complete-lesson" data-module="${n}"`
      ) +
      `<p>Which surah contains this dua?</p>${quizBtns}${quizFeedback}`
    );
  }

  if (n === 76) {
    const receivable = state.ledger
      .filter((x) => x[1] === 'receive')
      .reduce((acc, x) => acc + x[2], 0);
    const payable = state.ledger
      .filter((x) => x[1] === 'pay')
      .reduce((acc, x) => acc + x[2], 0);
    const rows = state.ledger
      .map((x) => `<tr><td>${escapeHtml(x[0])}</td><td>${escapeHtml(x[1])}</td><td>${x[2]}</td></tr>`)
      .join('');
    return (
      `<div class="twocol"><div class="demo-stat"><strong>${receivable} QAR</strong>Receivable</div>` +
      `<div class="demo-stat"><strong>${payable} QAR</strong>Payable</div></div>` +
      `<table><tr><th>Person</th><th>Type</th><th>QAR</th></tr>${rows}</table>` +
      field('debtName', 'Sample person') +
      field('debtAmount', 'Amount QAR', 'number') +
      `<select id="debtType"><option value="receive">Receivable</option><option value="pay">Payable</option></select> ` +
      actionBtn('Add sample record', 'data-action="add-ledger"') +
      `<p id="feedback" role="status"></p>`
    );
  }

  if (n === 83 || n === 75) {
    return (
      `<h3>Trusted contacts</h3><div class="panel">Sample family member · Invitation accepted</div>` +
      `<label><input type="checkbox" data-action="toggle-sharing" ${state.sharing ? 'checked' : ''}> Enable simulated sharing</label>` +
      note('No actual GPS or invitation.')
    );
  }

  if (n === 96) {
    const checks = ['Death evidence', 'Applicant identity', 'Relationship proof', 'Legal authority']
      .map((label) => `<label style="display:block"><input type="checkbox"> ${label} (sample)</label>`)
      .join('');
    return (
      `<h3>Legacy access request</h3>${checks}` +
      actionBtn(
        'Preview request',
        'data-action="preview-feedback" data-message="Sample request only; no submission or disclosure."'
      ) +
      `<p id="feedback" role="status"></p>`
    );
  }

  if ([28, 32, 33, 56, 60, 89].includes(n)) {
    return (
      `<h3>Illustrative financial summary</h3>` +
      `<div class="twocol"><div class="demo-stat"><strong>12,500 QAR</strong>Income</div>` +
      `<div class="demo-stat"><strong>9,000 QAR</strong>Expenses</div></div>` +
      `<p>Balance: 3,500 QAR</p>` +
      note('No payment, fundraising or real financial records.')
    );
  }

  if (n === 43) {
    const bloodGroups = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−']
      .map((g) => `<option>${g}</option>`)
      .join('');
    return (
      `<h3>Blood donor search</h3>` +
      `<label>Blood group <select>${bloodGroups}</select></label>` +
      field('city', 'Sample city') +
      actionBtn(
        'Preview search',
        'data-action="preview-feedback" data-message="No live registry connected. Contact a hospital for urgent needs."'
      ) +
      `<p id="feedback" role="status"></p>`
    );
  }

  if (n === 25 || n === 61) {
    return (
      `<div class="art">${n === 25 ? 'Official AQSA DEEN channel' : 'Haramain'}</div>` +
      note(
        n === 25
          ? 'External YouTube links may contain ads. Channel not connected.'
          : 'Authorized ad-free source pending. No live feed.'
      )
    );
  }

  if (n === 54 || n === 55) {
    return (
      `<h3>Equal membership</h3>` +
      field('demoEmail', 'Sample email') +
      actionBtn('Preview sign-in', 'data-action="preview-feedback" data-message="Authentication not connected."') +
      `<p id="feedback" role="status"></p>`
    );
  }

  if (n === 70) {
    return (
      `<p>In a real emergency, contact official local emergency services immediately.</p>` +
      note('No SOS message, police dispatch or location sharing is connected.')
    );
  }

  return '';
}

function modulePage(n) {
  currentModule = n;
  const mod = MODS[n - 1];
  if (!mod) return;
  const rows = SUBS.filter((sub) => sub.Parent === mod['Module ID']);
  const listHtml = rows
    .map((x) => `<li><small>${escapeHtml(x['Reference ID'])}</small><br>${escapeHtml(x['Name or scope'])}</li>`)
    .join('');

  openBox(
    mod.Name,
    `<p class="mod-id">${escapeHtml(mod['Module ID'])} · ${escapeHtml(mod['Baseline release'])} · ${escapeHtml(mod['Primary design package'])}</p>` +
      renderModuleSpecial(n) +
      `<h3>Planned scope & submodules</h3><ul class="module-list">${listHtml}</ul>` +
      note('Design review only. Listed submodules are requirements, not implemented services.')
  );
}

function addLedger() {
  const name = document.getElementById('debtName').value.trim();
  const amount = Number(document.getElementById('debtAmount').value);
  if (!name || !Number.isFinite(amount) || amount <= 0) {
    document.getElementById('feedback').textContent = 'Enter sample name and positive amount.';
    return;
  }
  const type = document.getElementById('debtType').value;
  state.ledger.push([name, type, amount]);
  modulePage(76);
}

function renderModuleGrid() {
  const query = document.getElementById('moduleQuery').value.toLowerCase();
  const release = document.getElementById('releaseFilter').value;
  const filtered = MODS.filter(
    (mod) =>
      (release === 'all' || mod['Baseline release'] === release) &&
      Object.values(mod).join(' ').toLowerCase().includes(query)
  );
  document.getElementById('moduleCount').textContent = `${filtered.length} / ${MODS.length}`;
  document.getElementById('moduleGrid').innerHTML =
    filtered
      .map((mod) => {
        const modNum = Number(mod['Module ID'].slice(4));
        return `<button class="tile" data-module="${modNum}">${icon('library')}<span class="mod-id">${escapeHtml(mod['Module ID'])} · ${escapeHtml(mod['Baseline release'])}</span><b>${escapeHtml(mod.Name)}</b><small>View planned screens</small></button>`;
      })
      .join('') || '<p>No matching modules.</p>';
}

function renderWorkspace() {
  const mode = document.getElementById('workspace').value;
  const panel = document.getElementById('workspacePanel');
  document.getElementById('publicPanel').hidden = mode !== 'public';
  panel.hidden = mode === 'public';
  if (mode === 'public') return;

  const isAdmin = mode === 'admin';
  const moduleIds = isAdmin
    ? [26, 27, 32, 47, 60, 96, 46, 50]
    : [23, 2, 6, 7, 55, 76, 83, 96, 12, 81];

  const tilesHtml = moduleIds
    .map(
      (n) =>
        `<button class="tile" data-module="${n}">${icon('library')}<b>${escapeHtml(MODS[n - 1].Name)}</b><small>${escapeHtml(MODS[n - 1]['Module ID'])}</small></button>`
    )
    .join('');

  panel.innerHTML =
    `<div class="workspace-head ${isAdmin ? 'admin-head' : ''}">` +
    `<small>${isAdmin ? 'GOVERNANCE · SAMPLE DATA' : 'MY PRIVATE SPACE'}</small>` +
    `<h1>${isAdmin ? 'Administration Portal' : 'Assalamu Alaikum'}</h1>` +
    `<p>${isAdmin ? 'Role-based operations preview' : 'Your worship, learning and responsibilities'}</p>` +
    `</div>` +
    `<div class="wrap section"><div class="twocol">` +
    `<div class="panel"><h3>${isAdmin ? 'Review queues' : 'Personal progress'}</h3>` +
    `<div class="demo-stat"><strong>${isAdmin ? '24' : `${prayers.filter(Boolean).length}/5`}</strong>${isAdmin ? 'Sample content reviews' : 'Prayers recorded'}</div>` +
    `<div class="demo-stat"><strong>${isAdmin ? '8' : dhikrCount}</strong>${isAdmin ? 'Sample legacy requests' : 'Dhikr session'}</div></div>` +
    `<div class="panel"><h3>${isAdmin ? 'Governance' : 'My learning'}</h3>` +
    `<div class="demo-stat"><strong>${isAdmin ? '12' : state.minutes}</strong>${isAdmin ? 'Sample support cases' : 'Reading minutes'}</div>` +
    note('Illustrative only · no login or privileges') +
    `</div></div><div class="grid">${tilesHtml}</div></div>`;
}

function initStaticSections() {
  for (const [id, keys] of Object.entries(SERVICE_GROUPS)) {
    const container = document.getElementById(id);
    container.innerHTML = keys
      .map(
        (key) =>
          `<button class="tile" data-service="${key}">${icon(key)}<b>${escapeHtml(SERVICES[key][0])}</b><small>${escapeHtml(SERVICES[key][1])}</small></button>`
      )
      .join('');
  }

  document.getElementById('daily').insertAdjacentHTML(
    'beforeend',
    `<button class="tile" data-module="12">${icon('quran')}<b>Hajj &amp; Umrah</b><small>Pilgrim Mode</small></button>` +
      `<button class="tile" data-action="scroll-registry">${icon('library')}<b>All 96 Modules</b><small>Full registry</small></button>`
  );

  document.getElementById('prayers').innerHTML = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
    .map((p, i) => `<div class="prayeritem">${icon(i === 0 || i === 4 ? 'salah' : 'sun')}<div>${p}</div><strong>--:--</strong></div>`)
    .join('');

  document.getElementById('liveart').insertAdjacentHTML('afterbegin', icon('live'));
  document.getElementById('lessonart').insertAdjacentHTML('afterbegin', icon('academy'));

  document.getElementById('bottom').innerHTML = [
    ['home', 'Home'],
    ['search', 'Explore'],
    ['deen', 'My Deen'],
    ['sos', 'Help'],
    ['account', 'Account'],
  ]
    .map(([key, label]) => `<button data-bottom="${key}">${icon(key)}${label}</button>`)
    .join('');
}

function handleDocumentClick(event) {
  const target = event.target.closest('[data-service], [data-module], [data-action], [data-bottom]');
  if (!target) return;

  if (target.dataset.service) {
    if (target.tagName === 'A') event.preventDefault();
    openService(target.dataset.service);
    return;
  }

  if (target.dataset.module) {
    modulePage(Number(target.dataset.module));
    return;
  }

  if (target.dataset.bottom) {
    const key = target.dataset.bottom;
    if (key === 'home') {
      location.hash = 'home';
    } else if (key === 'search') {
      toggleSearch(true);
      document.getElementById('search').scrollIntoView();
    } else {
      openService(key);
    }
    return;
  }

  const action = target.dataset.action;
  if (action === 'close-modal') {
    document.getElementById('modal').close();
  } else if (action === 'scroll-registry') {
    document.getElementById('registry').scrollIntoView();
  } else if (action === 'return-home') {
    document.getElementById('modal').close();
    document.getElementById('workspace').value = 'public';
    renderWorkspace();
    location.hash = 'home';
  } else if (action === 'add-minutes') {
    state.minutes += 2;
    modulePage(Number(target.dataset.module));
  } else if (action === 'dhikr-inc') {
    dhikrCount += 1;
    modulePage(23);
  } else if (action === 'dhikr-dec') {
    dhikrCount = Math.max(0, dhikrCount - 1);
    modulePage(23);
  } else if (action === 'dhikr-reset') {
    dhikrCount = 0;
    modulePage(23);
  } else if (action === 'hajj-inc') {
    const key = target.dataset.key;
    state[key] = Math.min(7, state[key] + 1);
    modulePage(12);
  } else if (action === 'hajj-dec') {
    const key = target.dataset.key;
    state[key] = Math.max(0, state[key] - 1);
    modulePage(12);
  } else if (action === 'hajj-reset') {
    state[target.dataset.key] = 0;
    modulePage(12);
  } else if (action === 'ramy-inc') {
    const idx = Number(target.dataset.index);
    state.ramy[idx] = Math.min(7, state.ramy[idx] + 1);
    modulePage(12);
  } else if (action === 'ramy-dec') {
    const idx = Number(target.dataset.index);
    state.ramy[idx] = Math.max(0, state.ramy[idx] - 1);
    modulePage(12);
  } else if (action === 'complete-lesson') {
    state.lesson = true;
    modulePage(Number(target.dataset.module));
  } else if (action === 'quiz-answer') {
    state.quiz = Number(target.dataset.index);
    modulePage(Number(target.dataset.module));
  } else if (action === 'add-ledger') {
    addLedger();
  } else if (action === 'preview-feedback') {
    const feedback = document.getElementById('feedback');
    if (feedback) {
      feedback.textContent = target.dataset.message || '';
    }
  }
}

function handleDocumentChange(event) {
  const target = event.target;
  if (target.dataset.check) {
    state[target.dataset.check][Number(target.dataset.index)] = target.checked;
  } else if (target.dataset.prayer !== undefined) {
    prayers[Number(target.dataset.prayer)] = target.checked;
    renderWorkspace();
  } else if (target.dataset.change === 'quran-goal') {
    state.goal = Number(target.value);
    modulePage(Number(target.dataset.module));
  } else if (target.dataset.action === 'toggle-sharing') {
    state.sharing = target.checked;
  }
}

function bootstrap() {
  initStaticSections();
  applyStudioSettings();
  renderSearchResults();
  renderModuleGrid();

  for (const id of ['device', 'motion', 'theme']) {
    document.getElementById(id).addEventListener('change', applyStudioSettings);
  }
  document.getElementById('workspace').addEventListener('change', renderWorkspace);
  document.getElementById('searchButton').addEventListener('click', () => toggleSearch());
  document.getElementById('query').addEventListener('input', renderSearchResults);
  document.getElementById('moduleQuery').addEventListener('input', renderModuleGrid);
  document.getElementById('releaseFilter').addEventListener('change', renderModuleGrid);

  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('change', handleDocumentChange);
}

bootstrap();

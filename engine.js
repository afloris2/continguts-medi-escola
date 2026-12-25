/* ==========================================================================
   MOTOR COMPARTIT SIEI (engine.js)
   Lògica comuna per a tots els temes: navegació, veu, accessibilitat,
   escombrat amb polsador, quiz, toca la zona, puzzle i memòria.
   ========================================================================== */

const CFG = window.TOPIC_CONFIG || {};
const ITEM_SVGS = CFG.itemsSvg || {};
const ITEM_META = CFG.itemsMeta || {};
const ALL_ITEM_KEYS = Object.keys(ITEM_SVGS);
const TOUCH_CFG = CFG.touchGame || {};
const PUZZLE_CFG = CFG.puzzleGame || {};

const NORMAL_SPEECH_RATE = 0.94;
const SLOW_SPEECH_RATE = 0.48; // 1/3 més lenta que 0.72

function colorize(svgStr, color) {
  return (svgStr || '')
    .replace('class="opt-svg"', 'style="color:' + color + ';width:100%;height:100%;"')
    .replace(/currentColor/g, color);
}

const GLOBAL_STORAGE_KEY = 'siei_global_prefs_v1';
const LEGACY_STORAGE_KEY = CFG.storageKey || 'siei_topic_prefs_v1';
let teacherLocked = false;
let speakVisualTimer = null;
let currentSlide = 0;
let voiceEnabled = true;
let sfxEnabled = true;
let autoAdvanceEnabled = true;
let speechRate = NORMAL_SPEECH_RATE;
let colorHintsEnabled = true;
let labelsEnabled = false;
let imagesEnabled = true;
let syllablesEnabled = false;
let uppercaseEnabled = false;
let dyslexiaFontEnabled = false;
let textScale = 1.0;
let bgMode = 'white'; // 'white' | 'soft' | 'contrast'
let motionEnabled = true;
let optionCount = 8; // 2, 4, 6, 8 o 15
let shuffleEnabled = true;
let progressiveHintEnabled = true;
let isReviewMode = false;
let phase2Mode = 'quiz'; // 'quiz' | 'listen' | 'timed'
let timedTotalSeconds = 60;
let scanEnabled = false;
let scanSpeedMs = 1600;
let scanTimer = null;
let scanIndex = -1;
let currentProfileId = 'normal';

const STUDENT_PROFILES = [
  {
    id: 'facil',
    name: 'Laia',
    level: 'Inici',
    desc: '2 opcions · Colors · Lenta',
    avatar: '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#fef3c7" stroke="#f59e0b" stroke-width="3"/><path d="M12 28C14 14 50 14 52 28C46 20 18 20 12 28Z" fill="#92400e"/><circle cx="14" cy="34" r="7" fill="#92400e"/><circle cx="50" cy="34" r="7" fill="#92400e"/><circle cx="24" cy="33" r="3" fill="#1e293b"/><circle cx="40" cy="33" r="3" fill="#1e293b"/><circle cx="19" cy="39" r="3.5" fill="#fca5a5" opacity="0.7"/><circle cx="45" cy="39" r="3.5" fill="#fca5a5" opacity="0.7"/><path d="M26 42Q32 48 38 42" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/></svg>',
    prefs: { optionCount: 2, colorHintsEnabled: true, labelsEnabled: true, imagesEnabled: true, syllablesEnabled: true, uppercaseEnabled: false, speechRate: SLOW_SPEECH_RATE, progressiveHintEnabled: true }
  },
  {
    id: 'normal',
    name: 'Marc',
    level: 'Mitjà',
    desc: '4 opcions · Noms · Colors',
    avatar: '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#fde68a" stroke="#0284c7" stroke-width="3"/><path d="M12 26C16 10 48 10 52 26C44 18 20 18 12 26Z" fill="#1e293b"/><path d="M22 14L28 22M34 12L36 22" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="34" r="3" fill="#1e293b"/><circle cx="40" cy="34" r="3" fill="#1e293b"/><path d="M25 43Q32 49 39 43" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/></svg>',
    prefs: { optionCount: 4, colorHintsEnabled: true, labelsEnabled: true, imagesEnabled: true, syllablesEnabled: false, uppercaseEnabled: false, speechRate: NORMAL_SPEECH_RATE, progressiveHintEnabled: true }
  },
  {
    id: 'reptes',
    name: 'Júlia',
    level: 'Avançat',
    desc: '8 opcions · Amb colors',
    avatar: '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#fed7aa" stroke="#ea580c" stroke-width="3"/><path d="M11 30C12 12 52 12 53 30C46 21 18 21 11 30Z" fill="#c2410c"/><rect x="18" y="29" width="12" height="9" rx="3" fill="none" stroke="#0f172a" stroke-width="2.5"/><rect x="34" y="29" width="12" height="9" rx="3" fill="none" stroke="#0f172a" stroke-width="2.5"/><line x1="30" y1="33" x2="34" y2="33" stroke="#0f172a" stroke-width="2.5"/><circle cx="24" cy="33.5" r="2.2" fill="#0f172a"/><circle cx="40" cy="33.5" r="2.2" fill="#0f172a"/><path d="M26 44Q32 49 38 44" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/></svg>',
    prefs: { optionCount: 8, colorHintsEnabled: true, labelsEnabled: false, imagesEnabled: true, syllablesEnabled: false, uppercaseEnabled: false, speechRate: NORMAL_SPEECH_RATE, progressiveHintEnabled: true }
  },
  {
    id: 'lectura',
    name: 'Pol',
    level: 'Lectura',
    desc: '6 opcions · Només text',
    avatar: '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#f5d0fe" stroke="#9333ea" stroke-width="3"/><circle cx="32" cy="33" r="24" fill="#fde68a"/><path d="M14 26C16 12 48 12 50 26Q40 19 32 24Q24 19 14 26Z" fill="#78350f"/><circle cx="24" cy="34" r="3" fill="#1e293b"/><circle cx="40" cy="34" r="3" fill="#1e293b"/><path d="M24 43Q32 48 40 43" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/><circle cx="19" cy="40" r="3" fill="#fb7185" opacity="0.5"/><circle cx="45" cy="40" r="3" fill="#fb7185" opacity="0.5"/></svg>',
    prefs: { optionCount: 6, colorHintsEnabled: false, labelsEnabled: true, imagesEnabled: false, syllablesEnabled: true, uppercaseEnabled: true, speechRate: SLOW_SPEECH_RATE, progressiveHintEnabled: true }
  },
  {
    id: 'polsador',
    name: 'Noa',
    level: 'Polsador',
    desc: '4 opcions · Escombrat',
    avatar: '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#bae6fd" stroke="#0284c7" stroke-width="3"/><circle cx="32" cy="33" r="23" fill="#fcd34d"/><path d="M12 27C14 13 50 13 52 27C44 21 20 21 12 27Z" fill="#0f172a"/><circle cx="24" cy="34" r="3" fill="#1e293b"/><circle cx="40" cy="34" r="3" fill="#1e293b"/><path d="M26 43Q32 49 38 43" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="24" r="4" fill="#38bdf8"/></svg>',
    prefs: { optionCount: 4, colorHintsEnabled: true, labelsEnabled: true, imagesEnabled: true, syllablesEnabled: false, uppercaseEnabled: false, speechRate: SLOW_SPEECH_RATE, progressiveHintEnabled: true, scanEnabled: true }
  }
];
let timedSecondsLeft = timedTotalSeconds;
let timedInterval = null;
let ACTIVE_SLIDES = [];
let isAdvancing = false;
let advanceTimer = null;
let audioCtx = null;
let selectedVoice = null;
const quizState = {};

const PRAISE_PHRASES = [
  'Molt bé!',
  'Genial!',
  'Perfecte!',
  'Ho has encertat!',
  'Fantàstic!',
  'Excel·lent!'
];

function getCurrentProfile() {
  return STUDENT_PROFILES.find(function (p) { return p.id === currentProfileId; }) || STUDENT_PROFILES[1] || STUDENT_PROFILES[0];
}

function getEnergyAvatarHtml(pct) {
  const prof = getCurrentProfile();
  let badge = '✨';
  if (pct >= 90) badge = '🥳';
  else if (pct >= 50) badge = '⭐';
  return '<div class="energy-avatar-svg" title="' + prof.name + '">' + prof.avatar + '</div>' +
         '<span class="energy-mascot-badge" aria-hidden="true">' + badge + '</span>';
}

function splitIconAndLabel(str, fallbackIcon, fallbackText) {
  const txt = (str || '').trim();
  if (!txt) return { icon: fallbackIcon, label: fallbackText };
  const idx = txt.indexOf(' ');
  if (idx > 0) {
    return { icon: txt.slice(0, idx).trim(), label: txt.slice(idx + 1).trim() };
  }
  return { icon: fallbackIcon, label: txt };
}

function savePrefs() {
  try {
    localStorage.setItem(GLOBAL_STORAGE_KEY, JSON.stringify({
      voiceEnabled, sfxEnabled, autoAdvanceEnabled, speechRate,
      colorHintsEnabled, labelsEnabled, imagesEnabled, syllablesEnabled, uppercaseEnabled,
      dyslexiaFontEnabled, textScale, bgMode, motionEnabled,
      optionCount, shuffleEnabled, progressiveHintEnabled, timedTotalSeconds,
      scanEnabled, scanSpeedMs, currentProfileId
    }));
  } catch (e) {}
}

function loadPrefs() {
  try {
    let raw = localStorage.getItem(GLOBAL_STORAGE_KEY);
    if (!raw && LEGACY_STORAGE_KEY) {
      raw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) localStorage.setItem(GLOBAL_STORAGE_KEY, raw);
    }
    if (!raw) {
      if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        motionEnabled = false;
      }
      return;
    }
    const p = JSON.parse(raw);
    if (typeof p.voiceEnabled === 'boolean') voiceEnabled = p.voiceEnabled;
    if (typeof p.sfxEnabled === 'boolean') sfxEnabled = p.sfxEnabled;
    if (typeof p.autoAdvanceEnabled === 'boolean') autoAdvanceEnabled = p.autoAdvanceEnabled;
    if (typeof p.speechRate === 'number') {
      speechRate = p.speechRate < 0.85 ? SLOW_SPEECH_RATE : NORMAL_SPEECH_RATE;
    }
    if (typeof p.colorHintsEnabled === 'boolean') colorHintsEnabled = p.colorHintsEnabled;
    if (typeof p.labelsEnabled === 'boolean') labelsEnabled = p.labelsEnabled;
    if (typeof p.imagesEnabled === 'boolean') imagesEnabled = p.imagesEnabled;
    if (typeof p.syllablesEnabled === 'boolean') syllablesEnabled = p.syllablesEnabled;
    if (typeof p.uppercaseEnabled === 'boolean') uppercaseEnabled = p.uppercaseEnabled;
    if (typeof p.dyslexiaFontEnabled === 'boolean') dyslexiaFontEnabled = p.dyslexiaFontEnabled;
    if (typeof p.textScale === 'number') textScale = Math.min(1.4, Math.max(0.8, p.textScale));
    if (typeof p.bgMode === 'string') bgMode = p.bgMode;
    if (typeof p.motionEnabled === 'boolean') motionEnabled = p.motionEnabled;
    if ([2, 4, 6, 8, 15].indexOf(p.optionCount) >= 0) optionCount = p.optionCount;
    if (typeof p.shuffleEnabled === 'boolean') shuffleEnabled = p.shuffleEnabled;
    if (typeof p.progressiveHintEnabled === 'boolean') progressiveHintEnabled = p.progressiveHintEnabled;
    if ([60, 90, 120, 240, 480].indexOf(p.timedTotalSeconds) >= 0) { timedTotalSeconds = p.timedTotalSeconds; timedSecondsLeft = timedTotalSeconds; }
    if (typeof p.scanEnabled === 'boolean') scanEnabled = p.scanEnabled;
    if ([2500, 1600, 1000].indexOf(p.scanSpeedMs) >= 0) scanSpeedMs = p.scanSpeedMs;
    if (typeof p.currentProfileId === 'string') currentProfileId = p.currentProfileId;
  } catch (e) {}
}

function applyPrefsToUI() {
  document.body.classList.toggle('use-color-hints', colorHintsEnabled);
  document.getElementById('btnColors').classList.toggle('is-active', colorHintsEnabled);

  document.body.classList.toggle('show-labels', labelsEnabled);
  document.getElementById('btnLabels').classList.toggle('is-active', labelsEnabled);

  document.body.classList.toggle('hide-images', !imagesEnabled);
  const btnImg = document.getElementById('btnImages');
  if (btnImg) btnImg.classList.toggle('is-active', imagesEnabled);

  document.body.classList.toggle('dyslexia-font', dyslexiaFontEnabled);
  const btnFont = document.getElementById('btnFont');
  btnFont.textContent = dyslexiaFontEnabled ? 'Alta llegibilitat' : 'Normal';
  btnFont.classList.toggle('is-active', dyslexiaFontEnabled);

  document.body.classList.toggle('uppercase-mode', uppercaseEnabled);
  const btnUpper = document.getElementById('btnUppercase');
  btnUpper.textContent = uppercaseEnabled ? 'Activat' : 'Desactivat';
  btnUpper.classList.toggle('is-active', uppercaseEnabled);

  const btnSyl = document.getElementById('btnSyllables');
  btnSyl.textContent = syllablesEnabled ? 'Activat' : 'Desactivat';
  btnSyl.classList.toggle('is-active', syllablesEnabled);

  const btnVoice = document.getElementById('btnVoice');
  btnVoice.textContent = voiceEnabled ? 'Activada' : 'Silenciada';
  btnVoice.classList.toggle('is-active', voiceEnabled);

  const isSlow = speechRate < 0.85;
  const btnRate = document.getElementById('btnRate');
  btnRate.textContent = isSlow ? 'Lenta' : 'Normal';
  btnRate.classList.toggle('is-active', isSlow);

  const btnSfx = document.getElementById('btnSfx');
  btnSfx.textContent = sfxEnabled ? 'Activats' : 'Silenciats';
  btnSfx.classList.toggle('is-active', sfxEnabled);

  const btnAuto = document.getElementById('btnAutoAdvance');
  btnAuto.textContent = autoAdvanceEnabled ? 'Automàtic' : 'Manual';
  btnAuto.classList.toggle('is-active', autoAdvanceEnabled);
  document.body.classList.toggle('manual-advance', !autoAdvanceEnabled);

  document.documentElement.style.setProperty('--text-scale', String(textScale));
  document.getElementById('textScaleVal').textContent = Math.round(textScale * 100) + '%';

  document.body.classList.remove('soft-bg', 'high-contrast');
  const btnBg = document.getElementById('btnBgMode');
  if (bgMode === 'soft') {
    document.body.classList.add('soft-bg');
    btnBg.textContent = 'Crema';
    btnBg.classList.add('is-active');
  } else if (bgMode === 'contrast') {
    document.body.classList.add('high-contrast');
    btnBg.textContent = 'Alt contrast';
    btnBg.classList.add('is-active');
  } else {
    btnBg.textContent = 'Blanc';
    btnBg.classList.remove('is-active');
  }

  document.body.classList.toggle('reduced-motion', !motionEnabled);
  const btnMot = document.getElementById('btnMotion');
  btnMot.textContent = motionEnabled ? 'Activades' : 'Reduïdes';
  btnMot.classList.toggle('is-active', motionEnabled);

  [2, 4, 6, 8, 15].forEach(function (n) {
    const b = document.getElementById('btnOpt' + n);
    if (b) b.classList.toggle('is-active', optionCount === n);
  });

  const btnShuf = document.getElementById('btnShuffle');
  if (btnShuf) {
    btnShuf.textContent = shuffleEnabled ? 'Activat' : 'Fix';
    btnShuf.classList.toggle('is-active', shuffleEnabled);
  }

  const btnHint = document.getElementById('btnHint');
  if (btnHint) {
    btnHint.textContent = progressiveHintEnabled ? 'Activada' : 'Desactivada';
    btnHint.classList.toggle('is-active', progressiveHintEnabled);
  }

  [60, 90, 120, 240, 480].forEach(function (sec) {
    const b = document.getElementById('btnTime' + sec);
    if (b) b.classList.toggle('is-active', timedTotalSeconds === sec);
  });
  const timedChoiceBtns = document.querySelectorAll('.timed-choice-btn');
  for (let i = 0; i < timedChoiceBtns.length; i++) {
    const sec = Number(timedChoiceBtns[i].getAttribute('data-sec'));
    timedChoiceBtns[i].classList.toggle('is-active', sec === timedTotalSeconds);
  }

  const btnScan = document.getElementById('btnScanToggle');
  if (btnScan) {
    btnScan.textContent = scanEnabled ? 'Activat' : 'Desactivat';
    btnScan.classList.toggle('is-active', scanEnabled);
  }
  const btnScanQuick = document.getElementById('btnScanQuick');
  if (btnScanQuick) {
    btnScanQuick.classList.toggle('is-active', scanEnabled);
    btnScanQuick.setAttribute('aria-pressed', String(scanEnabled));
  }
  const bSlow = document.getElementById('btnScanSlow');
  const bNorm = document.getElementById('btnScanNorm');
  const bFast = document.getElementById('btnScanFast');
  if (bSlow) bSlow.classList.toggle('is-active', scanSpeedMs === 2500);
  if (bNorm) bNorm.classList.toggle('is-active', scanSpeedMs === 1600);
  if (bFast) bFast.classList.toggle('is-active', scanSpeedMs === 1000);
  const scanInd = document.getElementById('scanIndicator');
  if (scanInd) scanInd.classList.toggle('is-visible', scanEnabled);

  renderCoverProfiles();
  updateEnergyBars(false);
  refreshDisplayedLabels();
}

function getDisplayLabel(key) {
  const meta = ITEM_META[key];
  if (!meta) return key;
  return syllablesEnabled ? meta.syllables : meta.label;
}

function refreshDisplayedLabels() {
  const nodes = document.querySelectorAll('[data-item-key]');
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].textContent = getDisplayLabel(nodes[i].getAttribute('data-item-key'));
  }
}

function formatQuestion(question, kw) {
  if (!kw) return question;
  const idx = question.toLowerCase().indexOf(kw.toLowerCase());
  if (idx === -1) return question;
  return question.slice(0, idx) + '<span class="kw">' + question.slice(idx, idx + kw.length) + '</span>' + question.slice(idx + kw.length);
}

function announceSR(msg) {
  const el = document.getElementById('srAnnouncer');
  if (!el) return;
  el.textContent = '';
  setTimeout(function () { el.textContent = msg; }, 20);
}

function pickNaturalCatalanVoice() {
  try {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const caVoices = voices.filter(v => (v.lang || '').toLowerCase().indexOf('ca') === 0);
    const pool = caVoices.length ? caVoices : voices.filter(v => (v.lang || '').toLowerCase().indexOf('es') === 0);
    if (!pool.length) return voices[0];
    pool.sort((a, b) => {
      const score = (v) => {
        const n = (v.name || '').toLowerCase();
        return (n.indexOf('natural') >= 0 ? 50 : 0) + (n.indexOf('neural') >= 0 ? 45 : 0) + (n.indexOf('google') >= 0 ? 40 : 0) + (n.indexOf('joana') >= 0 ? 35 : 0);
      };
      return score(b) - score(a);
    });
    return pool[0];
  } catch (e) { return null; }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    selectedVoice = pickNaturalCatalanVoice();
    window.speechSynthesis.onvoiceschanged = function () { selectedVoice = pickNaturalCatalanVoice(); };
  } catch (e) {}
}

function setSpeakingVisual(active) {
  if (speakVisualTimer) {
    clearTimeout(speakVisualTimer);
    speakVisualTimer = null;
  }
  document.body.classList.toggle('is-speaking-active', Boolean(active));
}

function stopSpeech() {
  setSpeakingVisual(false);
  try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
}

function speakText(text) {
  try {
    if (!voiceEnabled || !text || !('speechSynthesis' in window)) return;
    stopSpeech();
    let textFonetic = text
      .replace(/\bAmb\b/g, 'am')
      .replace(/\bamb\b/g, 'am');
    if (Array.isArray(CFG.phoneticReplacements)) {
      for (let i = 0; i < CFG.phoneticReplacements.length; i++) {
        textFonetic = textFonetic.replace(CFG.phoneticReplacements[i][0], CFG.phoneticReplacements[i][1]);
      }
    }
    const utter = new SpeechSynthesisUtterance(textFonetic);
    utter.lang = 'ca-ES';
    if (!selectedVoice) selectedVoice = pickNaturalCatalanVoice();
    if (selectedVoice) utter.voice = selectedVoice;
    utter.rate = speechRate;
    utter.pitch = 1.0;
    utter.volume = 1.0;

    utter.onstart = function () { setSpeakingVisual(true); };
    utter.onend = function () { setSpeakingVisual(false); };
    utter.onerror = function () { setSpeakingVisual(false); };

    setSpeakingVisual(true);
    const maxMs = Math.min(14000, Math.max(2500, Math.round((text.length * 105) / Math.max(0.45, speechRate))));
    speakVisualTimer = setTimeout(function () {
      if (!window.speechSynthesis.speaking) setSpeakingVisual(false);
    }, maxMs);

    window.speechSynthesis.speak(utter);
  } catch (e) {
    setSpeakingVisual(false);
  }
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function getQuizOptionsForDifficulty(slide) {
  const basePool = optionCount > 8 ? ALL_ITEM_KEYS : slide.options;
  const pool = basePool.filter(function (k) { return k !== slide.correct; });
  const chosen = shuffleEnabled ? shuffleArray(pool) : pool;
  const sliced = chosen.slice(0, optionCount - 1);
  sliced.push(slide.correct);
  return shuffleEnabled ? shuffleArray(sliced) : sliced;
}

function buildActiveSlides(reviewOnlyIds) {
  const cover = SLIDES_DATA[0];
  const vocabs = SLIDES_DATA.filter(function (s) { return s.type === 'vocab'; });
  const end = SLIDES_DATA[SLIDES_DATA.length - 1];
  let quizzes = SLIDES_DATA.filter(function (s) { return s.type === 'quiz'; });

  if (reviewOnlyIds && reviewOnlyIds.length) {
    isReviewMode = true;
    quizzes = quizzes.filter(function (q) { return reviewOnlyIds.indexOf(q.num) >= 0; });
  } else {
    isReviewMode = false;
  }

  if (shuffleEnabled) {
    quizzes = shuffleArray(quizzes);
  }

  const mappedQuizzes = quizzes.map(function (q, i) {
    return Object.assign({}, q, {
      displayNum: i + 1,
      origNum: q.num,
      activeOptions: getQuizOptionsForDifficulty(q)
    });
  });

  ACTIVE_SLIDES = isReviewMode
    ? [cover].concat(mappedQuizzes, [end])
    : [cover].concat(vocabs, mappedQuizzes, [end]);
}

function getGridClass() {
  if (optionCount === 2) return 'cols-2x1';
  if (optionCount === 4) return 'cols-2x2';
  if (optionCount === 6) return 'cols-3x2';
  if (optionCount === 15) return 'cols-15';
  return 'cols-4x2';
}

function speakCurrentSlide() {
  const slide = ACTIVE_SLIDES[currentSlide];
  if (!slide) return;
  if (slide.type === 'quiz') {
    if (phase2Mode === 'listen') {
      const meta = ITEM_META[slide.correct];
      const played = playItemSound(slide.correct);
      setTimeout(function () {
        speakText('Toca: ' + (meta ? meta.label : slide.correct));
      }, played ? 450 : 0);
    } else {
      speakText(slide.question);
    }
  } else if (slide.narration) speakText(slide.narration);
}

function stopTimedLoop() {
  if (timedInterval) {
    clearInterval(timedInterval);
    timedInterval = null;
  }
}

function updateTimerUI() {
  const pills = document.querySelectorAll('.timer-pill');
  for (let i = 0; i < pills.length; i++) {
    pills[i].textContent = '⏱️ ' + timedSecondsLeft + 's';
    pills[i].classList.toggle('is-visible', phase2Mode === 'timed');
    pills[i].classList.toggle('is-urgent', phase2Mode === 'timed' && timedSecondsLeft <= 10);
  }
}

function startTimedLoop() {
  stopTimedLoop();
  timedSecondsLeft = timedTotalSeconds;
  updateTimerUI();
  timedInterval = setInterval(function () {
    if (phase2Mode !== 'timed') { stopTimedLoop(); return; }
    const s = ACTIVE_SLIDES[currentSlide];
    if (!s || s.type !== 'quiz') return;
    timedSecondsLeft -= 1;
    if (timedSecondsLeft <= 0) {
      timedSecondsLeft = 0;
      updateTimerUI();
      stopTimedLoop();
      clearPendingAdvance();
      stopSpeech();
      currentSlide = ACTIVE_SLIDES.length - 1;
      updateView(true);
      return;
    }
    updateTimerUI();
  }, 1000);
}

function openTimedModal() {
  toggleProfileDropdown(false);
  const modal = document.getElementById('timedModalBackdrop');
  if (modal) {
    modal.classList.add('open');
    applyPrefsToUI();
    if (scanEnabled) setTimeout(startScanning, 200);
  }
}

function closeTimedModal() {
  const modal = document.getElementById('timedModalBackdrop');
  if (modal) modal.classList.remove('open');
  if (scanEnabled) setTimeout(startScanning, 200);
}

function confirmStartTimed() {
  closeTimedModal();
  startWithMode('timed');
}

function startWithMode(mode) {
  toggleProfileDropdown(false);
  closeTimedModal();
  phase2Mode = mode;
  stopTimedLoop();
  clearPendingAdvance();
  stopSpeech();
  resetQuizState();
  buildActiveSlides(null);
  renderAllSlides();
  applyPrefsToUI();
  // Salta directament al primer joc (després de la portada i els 3 vocabularis)
  const firstQuizIdx = ACTIVE_SLIDES.findIndex(function (s) { return s.type === 'quiz'; });
  currentSlide = firstQuizIdx >= 0 ? firstQuizIdx : 1;
  if (phase2Mode === 'timed') startTimedLoop();
  updateView(true);
}

function speakVocabCard(key, cardEl) {
  const meta = ITEM_META[key];
  const all = document.querySelectorAll('.vocab-card.is-speaking');
  for (let i = 0; i < all.length; i++) all[i].classList.remove('is-speaking');
  cardEl.classList.add('is-speaking');
  triggerIconAnim(cardEl, key);
  const played = playItemSound(key);
  setTimeout(function () {
    speakText(meta.label + '. ' + meta.func);
  }, played ? 420 : 0);
  announceSR(meta.label + ': ' + meta.func);
  setTimeout(function () { cardEl.classList.remove('is-speaking'); }, 1400);
}

function getAudioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
  return audioCtx;
}

function playTone(freq, start, duration, type, gainVal) {
  if (!sfxEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'triangle';
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(gainVal || 0.22, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

function playSuccess() {
  try {
    if (!sfxEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    playTone(523.25, now, 0.16, 'triangle', 0.22);
    playTone(659.25, now + 0.12, 0.18, 'triangle', 0.22);
    playTone(783.99, now + 0.24, 0.36, 'triangle', 0.25);
  } catch (e) {}
}

function playError() {
  try {
    if (!sfxEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    playTone(220, now, 0.18, 'sine', 0.18);
    playTone(175, now + 0.14, 0.26, 'sine', 0.18);
  } catch (e) {}
}

function playFanfare() {
  try {
    if (!sfxEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    playTone(523.25, now, 0.15, 'triangle', 0.2);
    playTone(659.25, now + 0.12, 0.15, 'triangle', 0.2);
    playTone(783.99, now + 0.24, 0.18, 'triangle', 0.22);
    playTone(1046.50, now + 0.38, 0.55, 'triangle', 0.26);
  } catch (e) {}
}

function playItemSound(key) {
  if (!sfxEnabled || !key) return false;
  const meta = ITEM_META[key];
  if (!meta) return false;

  if (meta.soundFile) {
    try {
      const audio = new Audio(meta.soundFile);
      audio.volume = 0.85;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { playSynthSound(meta.soundType); });
      }
      return true;
    } catch (e) {}
  }
  return playSynthSound(meta.soundType);
}

function playSynthSound(type) {
  if (!sfxEnabled || !type) return false;
  const ctx = getAudioCtx();
  if (!ctx) return false;
  const now = ctx.currentTime;

  function glide(f1, f2, start, dur, wave, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave || 'triangle';
    osc.frequency.setValueAtTime(f1, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), start + dur);
    g.gain.setValueAtTime(vol || 0.18, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
  }

  switch (type) {
    case 'bark':
      glide(360, 170, now, 0.13, 'sawtooth', 0.12);
      glide(390, 180, now + 0.18, 0.14, 'sawtooth', 0.12);
      return true;
    case 'meow':
      glide(520, 780, now, 0.16, 'triangle', 0.16);
      glide(780, 440, now + 0.16, 0.24, 'triangle', 0.16);
      return true;
    case 'moo':
      glide(175, 130, now, 0.45, 'sawtooth', 0.10);
      return true;
    case 'cluck':
      glide(620, 420, now, 0.08, 'triangle', 0.15);
      glide(680, 460, now + 0.11, 0.08, 'triangle', 0.15);
      glide(640, 400, now + 0.22, 0.09, 'triangle', 0.15);
      return true;
    case 'baa':
      glide(310, 350, now, 0.12, 'triangle', 0.14);
      glide(350, 290, now + 0.12, 0.14, 'triangle', 0.14);
      glide(290, 330, now + 0.26, 0.14, 'triangle', 0.12);
      return true;
    case 'gallop':
      playTone(190, now, 0.06, 'triangle', 0.18);
      playTone(230, now + 0.09, 0.06, 'triangle', 0.18);
      playTone(170, now + 0.18, 0.07, 'triangle', 0.2);
      return true;
    case 'roar':
      glide(180, 95, now, 0.42, 'sawtooth', 0.11);
      return true;
    case 'trumpet':
      glide(340, 760, now, 0.22, 'sawtooth', 0.11);
      glide(760, 580, now + 0.22, 0.2, 'sawtooth', 0.10);
      return true;
    case 'chatter':
      glide(480, 680, now, 0.1, 'sine', 0.16);
      glide(680, 460, now + 0.12, 0.1, 'sine', 0.16);
      glide(520, 740, now + 0.24, 0.12, 'sine', 0.16);
      return true;
    case 'bubbles':
      glide(420, 720, now, 0.09, 'sine', 0.15);
      glide(520, 880, now + 0.11, 0.09, 'sine', 0.15);
      glide(620, 1020, now + 0.22, 0.1, 'sine', 0.14);
      return true;
    case 'croak':
      glide(210, 340, now, 0.11, 'square', 0.08);
      glide(220, 370, now + 0.16, 0.13, 'square', 0.08);
      return true;
    case 'chirp':
      glide(1200, 1850, now, 0.09, 'sine', 0.14);
      glide(1350, 1950, now + 0.13, 0.1, 'sine', 0.14);
      return true;
    case 'flutter':
      playTone(880, now, 0.08, 'sine', 0.12);
      playTone(1046, now + 0.07, 0.08, 'sine', 0.12);
      playTone(1318, now + 0.14, 0.12, 'sine', 0.12);
      return true;
    case 'heartbeat':
      glide(110, 60, now, 0.12, 'sine', 0.26);
      glide(100, 55, now + 0.18, 0.14, 'sine', 0.22);
      return true;
    case 'breath':
      glide(260, 420, now, 0.24, 'sine', 0.10);
      glide(420, 220, now + 0.26, 0.26, 'sine', 0.10);
      return true;
    case 'ding':
      playTone(880, now, 0.16, 'sine', 0.16);
      playTone(1320, now + 0.08, 0.24, 'sine', 0.14);
      return true;
    case 'step':
      playTone(180, now, 0.08, 'triangle', 0.18);
      playTone(150, now + 0.2, 0.08, 'triangle', 0.18);
      return true;
    default:
      return false;
  }
}

function buildStepsBarHtml(activeSlideIdx) {
  let html = '<div class="steps-bar" aria-label="Progrés dels reptes">';
  for (let idx = 0; idx < ACTIVE_SLIDES.length; idx++) {
    const s = ACTIVE_SLIDES[idx];
    if (s.type !== 'quiz') continue;
    const st = quizState[idx];
    let cls = 'dot-step';
    let content = String(s.displayNum);
    if (st && st.firstTryCorrect) {
      cls += ' is-first-try';
      content = '★';
    } else if (st && st.solved) {
      cls += ' is-solved';
      content = '✓';
    }
    if (idx === activeSlideIdx) cls += ' is-current';
    html += `<span class="${cls}" aria-hidden="true">${content}</span>`;
  }
  html += '</div>';
  return html;
}

function updateEnergyBars(jump) {
  let totalQ = 0;
  let solvedQ = 0;
  let starsQ = 0;
  for (let idx = 0; idx < ACTIVE_SLIDES.length; idx++) {
    if (ACTIVE_SLIDES[idx].type !== 'quiz') continue;
    totalQ++;
    const st = quizState[idx];
    if (st && st.solved) solvedQ++;
    if (st && st.firstTryCorrect) starsQ++;
  }
  const pct = totalQ > 0 ? Math.round((solvedQ / totalQ) * 100) : 0;
  const avatarHtml = getEnergyAvatarHtml(pct);
  const fills = document.querySelectorAll('[id^="energyFill-"]');
  const labels = document.querySelectorAll('[id^="energyLabel-"]');
  const mascots = document.querySelectorAll('[id^="energyMascot-"]');
  for (let i = 0; i < fills.length; i++) fills[i].style.width = pct + '%';
  for (let i = 0; i < labels.length; i++) labels[i].textContent = pct + '% · ' + starsQ + ' ★';
  for (let i = 0; i < mascots.length; i++) {
    mascots[i].innerHTML = avatarHtml;
    if (jump && motionEnabled) {
      mascots[i].classList.remove('is-jumping');
      void mascots[i].offsetWidth;
      mascots[i].classList.add('is-jumping');
    }
  }
  // També refresquem els avatars dels mini-jocs si ja són al DOM
  const tbM = document.getElementById('tbMascot');
  if (tbM && !tbM.querySelector('svg')) tbM.innerHTML = getEnergyAvatarHtml(0);
  const pzM = document.getElementById('pzMascot');
  if (pzM && !pzM.querySelector('svg')) pzM.innerHTML = getEnergyAvatarHtml(0);
  const memM = document.getElementById('memMascot');
  if (memM && !memM.querySelector('svg')) memM.innerHTML = getEnergyAvatarHtml(0);
}

function refreshStepsBars() {
  const bars = document.querySelectorAll('.steps-bar');
  const newHtml = buildStepsBarHtml(currentSlide);
  for (let i = 0; i < bars.length; i++) bars[i].outerHTML = newHtml;
  updateEnergyBars(false);
}

function renderAllSlides() {
  const stage = document.getElementById('stage');
  const totalQuizzes = ACTIVE_SLIDES.filter(function (x) { return x.type === 'quiz'; }).length;
  const gridCls = getGridClass();
  const touchParts = splitIconAndLabel(TOUCH_CFG.btnLabel, '🎯', 'Toca');
  const puzzleParts = splitIconAndLabel(PUZZLE_CFG.btnLabel, '🧩', 'Puzzle');
  const prof = getCurrentProfile();

  stage.innerHTML = ACTIVE_SLIDES.map(function (s, idx) {
    if (s.type === 'cover') {
      return `
        <section class="slide dark cover-slide" id="slide-${idx}">
          <div class="cover-topbar">
            <div class="profile-dropdown-wrap">
              <button class="profile-dropdown-btn" id="profileDropdownBtn" type="button"
                      onclick="toggleProfileDropdown()" aria-expanded="false" aria-controls="profileDropdownMenu"
                      title="Canviar perfil d'alumne">
                <span class="profile-dropdown-avatar" id="profileDropdownAvatar">${prof.avatar}</span>
                <span id="profileDropdownLabel">${prof.name} · ${prof.level}</span>
                <span class="profile-dropdown-caret" aria-hidden="true">▾</span>
              </button>
              <div class="profile-dropdown-menu" id="profileDropdownMenu" role="menu" aria-label="Tria el perfil">
                <div class="profile-dropdown-header">👤 Perfil / Dificultat</div>
                <div id="coverProfilesGrid" style="display:flex;flex-direction:column;gap:6px;"></div>
              </div>
            </div>
          </div>

          <div class="cover-hero">
            <div class="cover-art-wrap">
              <div style="${CFG.coverStimStyle || 'width:clamp(120px,22vw,180px);height:clamp(120px,22vw,180px);'}">${STIM_SVGS[CFG.coverStimKey] || ''}</div>
            </div>
            <h1 class="cover-title">${CFG.title || ''}</h1>
          </div>

          <div class="cover-modes-grid" aria-label="Modes de joc">
            <button class="mode-card is-featured" type="button" onclick="startWithMode('quiz')">
              <span class="mode-icon" aria-hidden="true">▶</span>
              <span class="mode-title">Jugar</span>
              <span class="mode-sub">Respon les preguntes</span>
            </button>
            <button class="mode-card" type="button" onclick="startWithMode('listen')">
              <span class="mode-icon" aria-hidden="true">🎧</span>
              <span class="mode-title">Escolta i toca</span>
              <span class="mode-sub">Sense lectura</span>
            </button>
            <button class="mode-card" type="button" onclick="openTimedModal()">
              <span class="mode-icon" aria-hidden="true">⏱️</span>
              <span class="mode-title">Contrarellotge</span>
              <span class="mode-sub">Tria el temps</span>
            </button>
            <button class="mode-card" type="button" onclick="openTouchGame()">
              <span class="mode-icon" aria-hidden="true">${touchParts.icon}</span>
              <span class="mode-title">${touchParts.label}</span>
              <span class="mode-sub">Toca al dibuix</span>
            </button>
            <button class="mode-card" type="button" onclick="openPuzzleGame()">
              <span class="mode-icon" aria-hidden="true">${puzzleParts.icon}</span>
              <span class="mode-title">${puzzleParts.label}</span>
              <span class="mode-sub">Col·loca les peces</span>
            </button>
            <button class="mode-card" type="button" onclick="openMemoryGame()">
              <span class="mode-icon" aria-hidden="true">🃏</span>
              <span class="mode-title">Memòria</span>
              <span class="mode-sub">Troba les parelles</span>
            </button>
            <button class="mode-card" type="button" onclick="nextSlide()">
              <span class="mode-icon" aria-hidden="true">📖</span>
              <span class="mode-title">Vocabulari</span>
              <span class="mode-sub">Aprèn les paraules</span>
            </button>
          </div>
        </section>`;
    }
    if (s.type === 'vocab') {
      return `
        <section class="slide" id="slide-${idx}">
          <div class="slide-header">
            <h2 class="slide-title">${s.title}</h2>
            <span class="badge">Aprèn · Toca per escoltar</span>
          </div>
          <div class="vocab-grid">
            ${s.items.map(function (key) {
              const it = ITEM_META[key];
              return `
              <button type="button" class="vocab-card"
                      aria-label="${it.label}: ${it.func}"
                      onclick="speakVocabCard('${key}', this)">
                <span class="vocab-speak-hint" aria-hidden="true">🔊</span>
                ${colorize(ITEM_SVGS[key], it.color)}
                <div class="vocab-label" data-item-key="${key}">${getDisplayLabel(key)}</div>
                <div class="vocab-func">${it.func}</div>
              </button>`;
            }).join('')}
          </div>
          <div style="display:flex; justify-content:center; margin-top:14px; flex-shrink:0;">
            <button class="btn btn-primary" type="button" onclick="nextSlide()">Següent →</button>
          </div>
        </section>`;
    }
    if (s.type === 'quiz') {
      const isListen = phase2Mode === 'listen';
      return `
        <section class="slide" id="slide-${idx}">
          <div class="slide-header">
            <h2 class="slide-title">${isReviewMode ? 'Repàs ' : 'Joc '}${s.displayNum} / ${totalQuizzes}</h2>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="timer-pill ${phase2Mode === 'timed' ? 'is-visible' : ''}" id="timerPill-${idx}">⏱️ ${timedSecondsLeft}s</span>
              ${isListen ? '' : `<span class="stimulus-word">${s.word}</span>`}
            </div>
          </div>
          <div class="energy-bar-wrap" aria-label="Barra d'energia">
            <div class="energy-mascot" id="energyMascot-${idx}">${getEnergyAvatarHtml(0)}</div>
            <div class="energy-track"><div class="energy-fill" id="energyFill-${idx}"></div></div>
            <div class="energy-label" id="energyLabel-${idx}">0% · 0 ★</div>
          </div>
          ${buildStepsBarHtml(idx)}
          <div class="stimulus-bar" id="stimBar-${idx}">
            ${isListen ? '' : `<div class="stimulus-icon">${STIM_SVGS[s.stim]}</div>`}
            <div class="question-wrap">
              <div class="question-text">${isListen ? '🎧 Escolta i toca<span class="listen-word">: <span class="kw" data-item-key="' + s.correct + '">' + getDisplayLabel(s.correct) + '</span></span>' : formatQuestion(s.question, s.kw)}</div>
              <div class="feedback-banner" id="fb-${idx}" aria-live="polite"></div>
            </div>
            <button class="btn-audio-big" type="button" onclick="speakCurrentSlide()" aria-label="Escoltar la pregunta" title="Escoltar la pregunta">🔊</button>
          </div>
          <div class="options-grid ${gridCls}">
            ${s.activeOptions.map(function (opt) {
              const meta = ITEM_META[opt] || { label: opt, color: '#475569' };
              return `
              <button type="button" class="option-card"
                      style="--part-color:${meta.color};"
                      aria-label="${meta.label}"
                      onclick="handleAnswer(${idx}, '${opt}', this)">
                ${ITEM_SVGS[opt]}
                <span class="opt-label" data-item-key="${opt}">${getDisplayLabel(opt)}</span>
                <span class="check-mark" aria-hidden="true">✓</span>
              </button>`;
            }).join('')}
          </div>
        </section>`;
    }
    return `
      <section class="slide dark" id="slide-${idx}">
        <div class="confetti-layer" id="confettiLayer"></div>
        <div style="width:clamp(120px,24vw,175px);height:clamp(120px,24vw,175px);margin-bottom:10px;">${STIM_SVGS.trofeu}</div>
        <h1 class="cover-title" style="margin-bottom:12px;">Molt bé!</h1>
        <div class="score-pill" id="finalScore">★ 0 / 23</div>
        <div id="finalStars" style="font-size:1.3rem; margin-bottom:18px; max-width:520px; line-height:1.5;"></div>
        <div class="cover-actions">
          <button class="btn btn-primary" type="button" style="background:#facc15;color:#0f172a;box-shadow:0 8px 20px rgba(250,204,21,0.35);" onclick="openDiplomaModal()">🎓 Veure diploma / resum</button>
          <button class="btn btn-primary" type="button" id="btnReviewMistakes" style="display:none;background:#f59e0b;color:#0f172a;box-shadow:0 8px 20px rgba(245,158,11,0.35);" onclick="startReviewMistakes()">🔁 Repassa les que han costat</button>
          <button class="btn btn-primary" type="button" onclick="restartPresentation()">↺ Tornar a començar</button>
        </div>
      </section>`;
  }).join('') + `
    <section class="slide" id="slide-touch-scene" aria-label="${TOUCH_CFG.ariaLabel || 'Mini-joc interactiu'}">
          <div class="slide-header">
            <h2 class="slide-title">${TOUCH_CFG.btnLabel || 'Toca'}</h2>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="badge" id="tbProgress">1 / 12</span>
              <button class="nav-btn" type="button" onclick="closeTouchGame()">← Inici</button>
            </div>
          </div>
          <div class="energy-bar-wrap" aria-label="Barra d'energia del mini-joc">
            <div class="energy-mascot" id="tbMascot">${getEnergyAvatarHtml(0)}</div>
            <div class="energy-track"><div class="energy-fill" id="tbEnergyFill"></div></div>
            <div class="energy-label" id="tbEnergyLabel">0 / 12</div>
          </div>
          <div class="touch-body-layout">
            <div class="touch-body-prompt" id="tbPrompt">
              <span id="tbPromptText">Toca: ...</span>
              <button class="btn-audio-big" type="button" onclick="speakTouchTarget()" aria-label="Repetir instrucció">🔊</button>
            </div>
            <div class="${TOUCH_CFG.wrapClass || 'touch-scene-wrap'}">
              ${typeof TOUCH_CFG.buildSvg === 'function' ? TOUCH_CFG.buildSvg() : ''}
            </div>
          </div>
        </section>` + `
    <section class="slide" id="slide-puzzle" aria-label="${PUZZLE_CFG.ariaLabel || 'Puzzle'}">
          <div class="slide-header">
            <h2 class="slide-title">${PUZZLE_CFG.btnLabel || '🧩 Puzzle'}</h2>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="puzzle-diff-bar" role="group" aria-label="Dificultat del puzzle">
                <button type="button" class="nav-btn is-active" id="pzDiffEasy" onclick="setPuzzleDifficulty('easy')">🌱 Fàcil (6)</button>
                <button type="button" class="nav-btn" id="pzDiffNormal" onclick="setPuzzleDifficulty('normal')">⭐ Mitjà (8)</button>
                <button type="button" class="nav-btn" id="pzDiffExtra" onclick="setPuzzleDifficulty('extra')">🔥 Extra (12)</button>
              </div>
              <span class="badge" id="pzProgress">0 / 6</span>
            </div>
          </div>
          <div class="energy-bar-wrap" aria-label="Progrés del puzzle">
            <div class="energy-mascot" id="pzMascot">${getEnergyAvatarHtml(0)}</div>
            <div class="energy-track"><div class="energy-fill" id="pzEnergyFill"></div></div>
            <div class="energy-label" id="pzEnergyLabel">0 / 6</div>
          </div>
          <div class="puzzle-layout">
            <div class="puzzle-board-wrap">
              <div id="pzFeedback" style="font-weight:900;font-size:1.05rem;margin-bottom:8px;color:#0369a1;text-align:center;">${PUZZLE_CFG.feedbackInit || ''}</div>
              ${typeof PUZZLE_CFG.buildSvg === 'function' ? PUZZLE_CFG.buildSvg() : ''}
            </div>
            <div class="puzzle-pieces-panel">
              <div style="font-weight:900;font-size:1.05rem;">${PUZZLE_CFG.panelTitle || 'Peces per col·locar:'}</div>
              <div class="puzzle-pieces-grid" id="pzPiecesGrid"></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                <button type="button" class="btn btn-secondary" style="background:#e2e8f0;color:#0f172a;border-color:#cbd5e1;padding:10px 16px;font-size:0.95rem;" onclick="resetPuzzle()">↺ Reiniciar puzzle</button>
              </div>
            </div>
          </div>
        </section>` + `
    <section class="slide" id="slide-memory" aria-label="Joc de Memòria">
      <div class="slide-header">
        <h2 class="slide-title">🃏 Memòria</h2>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="puzzle-diff-bar" role="group" aria-label="Nivell de dificultat del joc de memòria">
            <button type="button" class="nav-btn is-active" id="memDiffEasy" onclick="setMemoryDifficulty('easy')">🌱 Fàcil (6)</button>
            <button type="button" class="nav-btn" id="memDiffNormal" onclick="setMemoryDifficulty('normal')">⭐ Mitjà (12)</button>
            <button type="button" class="nav-btn" id="memDiffExtra" onclick="setMemoryDifficulty('extra')">🔥 Avançat (16)</button>
          </div>
          <span class="badge" id="memProgress">0 / 3</span>
        </div>
      </div>
      <div class="energy-bar-wrap" aria-label="Progrés del joc de memòria">
        <div class="energy-mascot" id="memMascot">${getEnergyAvatarHtml(0)}</div>
        <div class="energy-track"><div class="energy-fill" id="memEnergyFill"></div></div>
        <div class="energy-label" id="memEnergyLabel">0 / 3 parelles</div>
      </div>
      <div class="memory-controls">
        <button type="button" class="nav-btn is-active" id="memModeImgImg" onclick="setMemoryMode('img-img')">🖼️ Imatge–Imatge</button>
        <button type="button" class="nav-btn" id="memModeImgWord" onclick="setMemoryMode('img-word')">🔤 Imatge–Paraula</button>
        <button type="button" class="nav-btn" onclick="resetMemoryGame()">↺ Reiniciar</button>
        <span id="memFeedback" style="font-weight:900;font-size:1rem;color:#0369a1;margin-left:6px;">Troba les parelles!</span>
      </div>
      <div class="memory-grid lvl-easy" id="memGrid" role="grid" aria-label="Tauler de cartes de memòria"></div>
    </section>`;

  ensureTimedModalExists();
}

function ensureTimedModalExists() {
  if (document.getElementById('timedModalBackdrop')) return;
  const modal = document.createElement('div');
  modal.id = 'timedModalBackdrop';
  modal.className = 'timed-modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Tria el temps del contrarellotge');
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeTimedModal();
  });
  modal.innerHTML = `
    <div class="timed-modal-card">
      <div class="timed-modal-title">⏱️ Contrarellotge</div>
      <div class="timed-modal-sub">Tria quants segons vols per fer el repte:</div>
      <div class="timed-options-grid">
        <button class="timed-choice-btn" data-sec="60" type="button" onclick="setTimedDuration(60)">60"</button>
        <button class="timed-choice-btn" data-sec="90" type="button" onclick="setTimedDuration(90)">90"</button>
        <button class="timed-choice-btn" data-sec="120" type="button" onclick="setTimedDuration(120)">120"</button>
        <button class="timed-choice-btn" data-sec="240" type="button" onclick="setTimedDuration(240)">240"</button>
        <button class="timed-choice-btn" data-sec="480" type="button" onclick="setTimedDuration(480)">480"</button>
      </div>
      <div class="timed-modal-actions">
        <button class="btn btn-primary" type="button" onclick="confirmStartTimed()">▶ Començar</button>
        <button class="btn btn-secondary" type="button" style="background:#e2e8f0;color:#0f172a;border-color:#cbd5e1;" onclick="closeTimedModal()">✕ Tancar</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
}

function updateView(shouldSpeak) {
  const total = ACTIVE_SLIDES.length;
  const slides = document.querySelectorAll('.slide');
  for (let i = 0; i < slides.length; i++) {
    slides[i].classList.toggle('active', i === currentSlide);
    if (i === currentSlide) slides[i].scrollTop = 0;
  }
  window.scrollTo(0, 0);
  document.getElementById('progressText').textContent = (currentSlide + 1) + ' / ' + total;
  document.getElementById('btnPrev').disabled = currentSlide === 0;
  document.getElementById('btnNext').disabled = currentSlide === total - 1;

  refreshStepsBars();
  if (scanEnabled) setTimeout(startScanning, 300);

  if (ACTIVE_SLIDES[currentSlide].type === 'end') {
    stopTimedLoop();
    let firstTryCount = 0;
    let totalQuizzes = 0;
    let mistakesCount = 0;
    let starsLine = '';
    for (let idx = 0; idx < ACTIVE_SLIDES.length; idx++) {
      const s = ACTIVE_SLIDES[idx];
      if (s.type !== 'quiz') continue;
      totalQuizzes++;
      const st = quizState[idx];
      if (st && st.firstTryCorrect) { firstTryCount++; starsLine += '★ '; }
      else if (st && st.solved) { mistakesCount++; starsLine += '✓ '; }
      else { mistakesCount++; starsLine += '○ '; }
    }
    const timeNote = phase2Mode === 'timed' ? (timedSecondsLeft > 0 ? ' · ⏱️ ' + timedSecondsLeft + 's restants' : ' · ⏱️ Temps esgotat!') : '';
    document.getElementById('finalScore').textContent = '★ ' + firstTryCount + ' / ' + totalQuizzes + ' al 1r intent' + timeNote;
    document.getElementById('finalStars').textContent = starsLine.trim();
    const btnRev = document.getElementById('btnReviewMistakes');
    if (btnRev) {
      btnRev.style.display = mistakesCount > 0 ? 'inline-flex' : 'none';
      btnRev.textContent = '🔁 Repassa les ' + mistakesCount + ' que han costat';
    }
    if (motionEnabled) spawnConfetti();
    playFanfare();
    if (shouldSpeak) setTimeout(function () { speakCurrentSlide(); }, 650);
  } else if (shouldSpeak) {
    setTimeout(function () { speakCurrentSlide(); }, 280);
  }
}

function clearPendingAdvance() {
  if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
  isAdvancing = false;
}

function goHomeMenu() {
  toggleProfileDropdown(false);
  closeTimedModal();
  stopTimedLoop();
  clearPendingAdvance();
  stopSpeech();
  const tbSlide = document.getElementById('slide-touch-scene');
  if (tbSlide) tbSlide.classList.remove('active');
  const pzSlide = document.getElementById('slide-puzzle');
  if (pzSlide) pzSlide.classList.remove('active');
  const memSlide = document.getElementById('slide-memory');
  if (memSlide) memSlide.classList.remove('active');
  currentSlide = 0;
  updateView(true);
}

function goToSlide(idx) {
  if (idx < 0 || idx >= ACTIVE_SLIDES.length) return;
  clearPendingAdvance();
  stopSpeech();
  currentSlide = idx;
  updateView(true);
}

function handleAnswer(slideIdx, chosenKey, cardEl) {
  if (isAdvancing) return;
  const slide = ACTIVE_SLIDES[slideIdx];
  if (!quizState[slideIdx]) {
    quizState[slideIdx] = { attempts: 0, firstTryCorrect: false, solved: false };
  }
  const st = quizState[slideIdx];
  const isCorrect = chosenKey === slide.correct;
  const stimBar = document.getElementById('stimBar-' + slideIdx);
  const fb = document.getElementById('fb-' + slideIdx);
  const slideEl = document.getElementById('slide-' + slideIdx);

  cardEl.classList.remove('is-correct', 'is-wrong');
  void cardEl.offsetWidth;

  if (isCorrect) {
    stopSpeech();
    if (!st.solved && st.attempts === 0) st.firstTryCorrect = true;
    st.solved = true;
    if (slideEl) {
      const hinted = slideEl.querySelectorAll('.option-card.is-hint');
      for (let i = 0; i < hinted.length; i++) hinted[i].classList.remove('is-hint');
    }
    cardEl.classList.remove('is-dimmed', 'is-hint');
    cardEl.classList.add('is-correct');
    triggerIconAnim(cardEl, slide.correct);
    spawnStarBurst(cardEl);
    refreshStepsBars();
    updateEnergyBars(true);

    const meta = ITEM_META[slide.correct];
    const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
    const msg = '✓ ' + praise + ' ' + (meta ? meta.label : slide.correct) + '.';
    if (stimBar) stimBar.classList.add('is-ok');
    if (fb) { fb.textContent = msg; fb.classList.add('show'); }
    announceSR(praise + ' ' + (meta ? meta.label : slide.correct));
    playSuccess();
    setTimeout(function () { playItemSound(slide.correct); }, 280);
    speakText(praise + ' ' + (meta ? meta.label : slide.correct));

    if (autoAdvanceEnabled) {
      isAdvancing = true;
      advanceTimer = setTimeout(function () {
        isAdvancing = false;
        advanceTimer = null;
        if (currentSlide === slideIdx) nextSlide();
      }, 1650);
    }
  } else {
    st.attempts += 1;
    cardEl.classList.add('is-wrong');
    announceSR('Torna-ho a provar.');
    playError();
    setTimeout(function () {
      cardEl.classList.remove('is-wrong');
      if (!st.solved) cardEl.classList.add('is-dimmed');
    }, 550);

    if (progressiveHintEnabled && !st.solved && st.attempts >= 2 && slideEl) {
      const buttons = slideEl.querySelectorAll('.option-card');
      for (let i = 0; i < buttons.length; i++) {
        const onClickAttr = buttons[i].getAttribute('onclick') || '';
        if (onClickAttr.indexOf("'" + slide.correct + "'") >= 0) {
          buttons[i].classList.add('is-hint');
        }
      }
    }
  }
}

function spawnConfetti() {
  const layer = document.getElementById('confettiLayer');
  if (!layer) return;
  layer.innerHTML = '';
  const colors = ['#facc15', '#38bdf8', '#4ade80', '#f472b6', '#fb923c', '#a78bfa'];
  for (let i = 0; i < 36; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left = (Math.random() * 100) + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = (2.4 + Math.random() * 2.6) + 's';
    p.style.animationDelay = (Math.random() * 1.5) + 's';
    layer.appendChild(p);
  }
}

function nextSlide() {
  toggleProfileDropdown(false);
  clearPendingAdvance();
  stopSpeech();
  if (currentSlide < ACTIVE_SLIDES.length - 1) {
    currentSlide++;
    updateView(true);
  }
}

function prevSlide() {
  toggleProfileDropdown(false);
  clearPendingAdvance();
  stopSpeech();
  if (currentSlide > 0) {
    currentSlide--;
    updateView(true);
  }
}

function resetQuizState() {
  for (const k in quizState) {
    if (Object.prototype.hasOwnProperty.call(quizState, k)) delete quizState[k];
  }
}

function restartPresentation() {
  stopTimedLoop();
  clearPendingAdvance();
  stopSpeech();
  resetQuizState();
  buildActiveSlides(null);
  renderAllSlides();
  applyPrefsToUI();
  currentSlide = 0;
  updateView(true);
}

function startReviewMistakes() {
  clearPendingAdvance();
  stopSpeech();
  const mistakeIds = [];
  for (let idx = 0; idx < ACTIVE_SLIDES.length; idx++) {
    const s = ACTIVE_SLIDES[idx];
    if (s.type !== 'quiz') continue;
    const st = quizState[idx];
    if (!st || !st.firstTryCorrect) {
      mistakeIds.push(s.origNum || s.num);
    }
  }
  if (!mistakeIds.length) {
    restartPresentation();
    return;
  }
  resetQuizState();
  buildActiveSlides(mistakeIds);
  renderAllSlides();
  applyPrefsToUI();
  currentSlide = 1;
  updateView(true);
}

function setOptionCount(n) {
  if (optionCount === n) return;
  optionCount = n;
  savePrefs();
  const prevQuizIds = isReviewMode
    ? ACTIVE_SLIDES.filter(function (s) { return s.type === 'quiz'; }).map(function (s) { return s.origNum || s.num; })
    : null;
  resetQuizState();
  buildActiveSlides(prevQuizIds);
  renderAllSlides();
  applyPrefsToUI();
  if (currentSlide >= ACTIVE_SLIDES.length) currentSlide = 0;
  updateView(false);
}

function toggleShuffle() {
  shuffleEnabled = !shuffleEnabled;
  savePrefs();
  const prevQuizIds = isReviewMode
    ? ACTIVE_SLIDES.filter(function (s) { return s.type === 'quiz'; }).map(function (s) { return s.origNum || s.num; })
    : null;
  resetQuizState();
  buildActiveSlides(prevQuizIds);
  renderAllSlides();
  applyPrefsToUI();
  currentSlide = 0;
  updateView(false);
}

function toggleProgressiveHint() {
  progressiveHintEnabled = !progressiveHintEnabled;
  savePrefs();
  applyPrefsToUI();
}

function setTimedDuration(seconds) {
  timedTotalSeconds = seconds;
  if (phase2Mode !== 'timed' || (ACTIVE_SLIDES[currentSlide] && ACTIVE_SLIDES[currentSlide].type !== 'quiz')) {
    timedSecondsLeft = timedTotalSeconds;
  }
  savePrefs();
  applyPrefsToUI();
  updateTimerUI();
}

function spawnStarBurst(cardEl) {
  if (!motionEnabled || !cardEl) return;
  const old = cardEl.querySelector('.star-burst');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'star-burst';
  wrap.setAttribute('aria-hidden', 'true');

  const borderCoords = [
    { left: '0%',   top: '0%',   char: '★', delay: '0s' },
    { left: '50%',  top: '0%',   char: '✦', delay: '0.12s' },
    { left: '100%', top: '0%',   char: '★', delay: '0.06s' },
    { left: '100%', top: '50%',  char: '✦', delay: '0.18s' },
    { left: '100%', top: '100%', char: '★', delay: '0.09s' },
    { left: '50%',  top: '100%', char: '✦', delay: '0.21s' },
    { left: '0%',   top: '100%', char: '★', delay: '0.03s' },
    { left: '0%',   top: '50%',  char: '✦', delay: '0.15s' }
  ];
  borderCoords.forEach(function (bc) {
    const b = document.createElement('span');
    b.className = 'border-star';
    b.textContent = bc.char;
    b.style.left = bc.left;
    b.style.top = bc.top;
    b.style.animationDelay = bc.delay;
    wrap.appendChild(b);
  });

  const stars = [
    { tx: '-74px', ty: '-58px', rot: '-28deg', char: '★', delay: '0s' },
    { tx: '74px',  ty: '-56px', rot: '32deg',  char: '✦', delay: '0.04s' },
    { tx: '-82px', ty: '24px',  rot: '-20deg', char: '✦', delay: '0.08s' },
    { tx: '82px',  ty: '26px',  rot: '24deg',  char: '★', delay: '0.06s' },
    { tx: '-22px', ty: '-72px', rot: '-14deg', char: '★', delay: '0.02s' },
    { tx: '24px',  ty: '-70px', rot: '18deg',  char: '✦', delay: '0.1s' },
    { tx: '0px',   ty: '68px',  rot: '12deg',  char: '★', delay: '0.05s' }
  ];
  stars.forEach(function (st) {
    const el = document.createElement('span');
    el.className = 'star-sparkle';
    el.textContent = st.char;
    el.style.setProperty('--tx', st.tx);
    el.style.setProperty('--ty', st.ty);
    el.style.setProperty('--rot', st.rot);
    el.style.animationDelay = st.delay;
    wrap.appendChild(el);
  });
  cardEl.appendChild(wrap);
  setTimeout(function () { if (wrap.parentNode) wrap.remove(); }, 1600);
}

function triggerIconAnim(cardEl, key) {
  if (!motionEnabled || !cardEl || !key) return;
  const cls = 'anim-icon-' + key;
  cardEl.classList.remove(cls);
  void cardEl.offsetWidth;
  cardEl.classList.add(cls);
  setTimeout(function () { cardEl.classList.remove(cls); }, 1800);
}

function openDiplomaModal() {
  const scoreEl = document.getElementById('finalScore');
  const starsEl = document.getElementById('finalStars');
  document.getElementById('diplomaStats').textContent = scoreEl ? scoreEl.textContent : '★ 0 / 0';
  document.getElementById('diplomaStars').textContent = starsEl ? starsEl.textContent : '';
  const avui = new Date();
  document.getElementById('diplomaDate').textContent = 'Data: ' + avui.toLocaleDateString('ca-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('diplomaBackdrop').classList.add('open');
}

function closeDiplomaModal() {
  document.getElementById('diplomaBackdrop').classList.remove('open');
}

function copyDiplomaSummary() {
  const nom = (document.getElementById('diplomaNameInput').value || 'Alumne/a').trim();
  const stats = document.getElementById('diplomaStats').textContent;
  const dateTxt = document.getElementById('diplomaDate').textContent;
  const text = '🏆 Diploma — ' + (CFG.diplomaTopicName || CFG.title || 'Activitat') + ' (SIEI)\nNom: ' + nom + '\nResultat: ' + stats + '\n' + dateTxt;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      alert('Resum copiat al porta-retalls!');
    }).catch(function () {
      prompt('Copia aquest resum:', text);
    });
  } else {
    prompt('Copia aquest resum:', text);
  }
}

const TB_ITEMS = TOUCH_CFG.items || [];
let tbOrder = [];
let tbIndex = 0;
let tbErrors = 0;
let tbBusy = false;

function openTouchGame() {
  toggleProfileDropdown(false);
  stopTimedLoop();
  clearPendingAdvance();
  stopSpeech();
  tbOrder = shuffleArray(TB_ITEMS);
  tbIndex = 0;
  tbErrors = 0;
  tbBusy = false;
  const slides = document.querySelectorAll('.slide');
  for (let i = 0; i < slides.length; i++) slides[i].classList.remove('active');
  const tbSlide = document.getElementById('slide-touch-scene');
  if (tbSlide) tbSlide.classList.add('active');
  document.getElementById('progressText').textContent = TOUCH_CFG.progressEmoji || '🎯';
  updateTouchUI(false);
  setTimeout(speakTouchTarget, 260);
  if (scanEnabled) setTimeout(startScanning, 320);
}

function closeTouchGame() {
  stopSpeech();
  const tbSlide = document.getElementById('slide-touch-scene');
  if (tbSlide) tbSlide.classList.remove('active');
  currentSlide = 0;
  updateView(true);
}

function clearTouchStars() {
  const olds = document.querySelectorAll('#slide-touch-scene .touch-star-burst');
  for (let i = 0; i < olds.length; i++) olds[i].remove();
}

function spawnSvgStarsInContainer(targetEl, wrapSelector) {
  if (!motionEnabled || !targetEl) return;
  const wrap = targetEl.closest(wrapSelector);
  if (!wrap) return;
  const r = targetEl.getBoundingClientRect();
  const wr = wrap.getBoundingClientRect();
  if (!r.width || !r.height) return;

  const burst = document.createElement('div');
  burst.className = 'touch-star-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = (r.left - wr.left) + 'px';
  burst.style.top = (r.top - wr.top) + 'px';
  burst.style.width = r.width + 'px';
  burst.style.height = r.height + 'px';

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const xPct = 50 + Math.cos(angle) * 56;
    const yPct = 50 + Math.sin(angle) * 56;
    const b = document.createElement('span');
    b.className = 'border-star';
    b.textContent = i % 2 === 0 ? '★' : '✦';
    b.style.left = xPct.toFixed(1) + '%';
    b.style.top = yPct.toFixed(1) + '%';
    b.style.animationDelay = (i * 0.06) + 's';
    burst.appendChild(b);
  }

  const sparks = [
    { tx: '-58px', ty: '-46px', rot: '-26deg', char: '★', delay: '0s' },
    { tx: '58px',  ty: '-44px', rot: '28deg',  char: '✦', delay: '0.04s' },
    { tx: '-64px', ty: '22px',  rot: '-18deg', char: '✦', delay: '0.08s' },
    { tx: '64px',  ty: '24px',  rot: '22deg',  char: '★', delay: '0.06s' },
    { tx: '0px',   ty: '-62px', rot: '14deg',  char: '★', delay: '0.02s' },
    { tx: '0px',   ty: '60px',  rot: '-14deg', char: '✦', delay: '0.09s' }
  ];
  sparks.forEach(function (st) {
    const el = document.createElement('span');
    el.className = 'star-sparkle';
    el.textContent = st.char;
    el.style.setProperty('--tx', st.tx);
    el.style.setProperty('--ty', st.ty);
    el.style.setProperty('--rot', st.rot);
    el.style.animationDelay = st.delay;
    burst.appendChild(el);
  });

  wrap.appendChild(burst);
  setTimeout(function () { if (burst.parentNode) burst.remove(); }, 1400);
}

function spawnTouchStars(zoneEl) {
  spawnSvgStarsInContainer(zoneEl, '.touch-scene-wrap, .touch-body-svg-wrap');
}

function clearPuzzleStars() {
  const olds = document.querySelectorAll('#slide-puzzle .touch-star-burst');
  for (let i = 0; i < olds.length; i++) olds[i].remove();
}

function spawnPuzzleStars(slotEl) {
  spawnSvgStarsInContainer(slotEl, '.puzzle-board-wrap');
}

function updateTouchUI(jump, keepHighlight) {
  const done = tbIndex >= tbOrder.length;
  const pct = tbOrder.length ? Math.round((tbIndex / tbOrder.length) * 100) : 0;
  document.getElementById('tbProgress').textContent = done ? '✓ Fet!' : (tbIndex + 1) + ' / ' + tbOrder.length;
  document.getElementById('tbEnergyFill').style.width = pct + '%';
  document.getElementById('tbEnergyLabel').textContent = tbIndex + ' / ' + tbOrder.length;
  const mascot = document.getElementById('tbMascot');
  if (mascot) {
    mascot.innerHTML = getEnergyAvatarHtml(pct);
    if (jump && motionEnabled) {
      mascot.classList.remove('is-jumping');
      void mascot.offsetWidth;
      mascot.classList.add('is-jumping');
    }
  }
  if (keepHighlight) return;

  clearTouchStars();
  const zones = document.querySelectorAll(TOUCH_CFG.zoneSelector || '.body-zone, .animal-zone');
  for (let i = 0; i < zones.length; i++) {
    zones[i].classList.remove('is-hit-ok', 'is-hit-wrong', 'is-hint-zone');
  }
  const promptEl = document.getElementById('tbPrompt');
  const promptTxt = document.getElementById('tbPromptText');
  if (done) {
    promptEl.classList.add('is-ok');
    promptTxt.textContent = TOUCH_CFG.doneText || '🎉 Molt bé! Has acabat!';
  } else {
    promptEl.classList.remove('is-ok');
    const target = tbOrder[tbIndex];
    promptTxt.innerHTML = 'Toca: <span data-item-key="' + target + '">' + getDisplayLabel(target) + '</span>';
  }
}

function speakTouchTarget() {
  if (tbIndex >= tbOrder.length) {
    speakText(TOUCH_CFG.doneSpeech || 'Molt bé! Has acabat!');
    return;
  }
  const target = tbOrder[tbIndex];
  const meta = ITEM_META[target];
  speakText('Toca: ' + (meta ? meta.label : target));
}

function handleTouchZoneClick(partKey, zoneEl) {
  if (tbBusy || tbIndex >= tbOrder.length) return;
  const target = tbOrder[tbIndex];
  const promptEl = document.getElementById('tbPrompt');
  const promptTxt = document.getElementById('tbPromptText');
  if (partKey === target) {
    tbBusy = true;
    tbErrors = 0;
    clearTouchStars();
    const allZones = document.querySelectorAll(TOUCH_CFG.zoneSelector || '.body-zone, .animal-zone');
    for (let i = 0; i < allZones.length; i++) {
      allZones[i].classList.remove('is-hit-wrong', 'is-hint-zone');
    }
    const hits = document.querySelectorAll((TOUCH_CFG.zoneSelector || '.body-zone, .animal-zone') + '[data-part="' + partKey + '"]');
    for (let i = 0; i < hits.length; i++) {
      hits[i].classList.add('is-hit-ok');
      spawnTouchStars(hits[i]);
    }
    const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
    const meta = ITEM_META[partKey];
    promptEl.classList.add('is-ok');
    promptTxt.textContent = '✓ ' + praise + ' ' + (meta ? meta.label : partKey);
    playSuccess();
    speakText(praise + ' ' + (meta ? meta.label : partKey));
    tbIndex++;
    updateTouchUI(true, true);
    if (tbIndex >= tbOrder.length) {
      playFanfare();
      setTimeout(function () {
        tbBusy = false;
        updateTouchUI(false, false);
      }, 1350);
    } else {
      setTimeout(function () {
        tbBusy = false;
        updateTouchUI(false, false);
        speakTouchTarget();
      }, 1350);
    }
  } else {
    tbErrors++;
    zoneEl.classList.add('is-hit-wrong');
    playError();
    const clickedMeta = ITEM_META[partKey];
    speakText('Això és ' + (clickedMeta ? clickedMeta.label : partKey));
    setTimeout(function () { zoneEl.classList.remove('is-hit-wrong'); }, 550);
    if (progressiveHintEnabled && tbErrors >= 2) {
      const hintZones = document.querySelectorAll((TOUCH_CFG.zoneSelector || '.body-zone, .animal-zone') + '[data-part="' + target + '"]');
      for (let i = 0; i < hintZones.length; i++) hintZones[i].classList.add('is-hint-zone');
    }
  }
}

function toggleProfileDropdown(forceState) {
  const menu = document.getElementById('profileDropdownMenu');
  const btn = document.getElementById('profileDropdownBtn');
  if (!menu || !btn) return;
  const isOpen = typeof forceState === 'boolean' ? forceState : !menu.classList.contains('open');
  menu.classList.toggle('open', isOpen);
  btn.setAttribute('aria-expanded', String(isOpen));
  if (scanEnabled) setTimeout(startScanning, 180);
}

function renderCoverProfiles() {
  const prof = getCurrentProfile();
  const av = document.getElementById('profileDropdownAvatar');
  const lbl = document.getElementById('profileDropdownLabel');
  if (av) av.innerHTML = prof.avatar;
  if (lbl) lbl.textContent = prof.name + ' · ' + prof.level;

  const grid = document.getElementById('coverProfilesGrid');
  if (!grid) return;
  grid.innerHTML = STUDENT_PROFILES.map(function (p) {
    const active = p.id === currentProfileId ? ' is-active' : '';
    return '<button type="button" class="profile-chip' + active + '" role="menuitem" onclick="applyProfile(\'' + p.id + '\')">' +
      '<div class="profile-chip-avatar">' + p.avatar + '</div>' +
      '<div class="profile-chip-info">' +
        '<span>' + p.name + ' · ' + p.level + '</span>' +
        '<small>' + p.desc + '</small>' +
      '</div>' +
    '</button>';
  }).join('');
}

function applyProfile(profileId) {
  const prof = STUDENT_PROFILES.find(function (p) { return p.id === profileId; });
  if (!prof) return;
  currentProfileId = prof.id;
  const pr = prof.prefs;
  if (typeof pr.optionCount === 'number') optionCount = pr.optionCount;
  if (typeof pr.colorHintsEnabled === 'boolean') colorHintsEnabled = pr.colorHintsEnabled;
  if (typeof pr.labelsEnabled === 'boolean') labelsEnabled = pr.labelsEnabled;
  if (typeof pr.imagesEnabled === 'boolean') imagesEnabled = pr.imagesEnabled;
  if (typeof pr.syllablesEnabled === 'boolean') syllablesEnabled = pr.syllablesEnabled;
  if (typeof pr.uppercaseEnabled === 'boolean') uppercaseEnabled = pr.uppercaseEnabled;
  if (typeof pr.speechRate === 'number') speechRate = pr.speechRate;
  if (typeof pr.progressiveHintEnabled === 'boolean') progressiveHintEnabled = pr.progressiveHintEnabled;
  if (typeof pr.scanEnabled === 'boolean') scanEnabled = pr.scanEnabled;
  else scanEnabled = false;
  savePrefs();
  toggleProfileDropdown(false);
  resetQuizState();
  buildActiveSlides(null);
  renderAllSlides();
  applyPrefsToUI();
  updateView(false);
  if (scanEnabled) startScanning(); else stopScanning();
  speakText('Perfil ' + prof.name + ' activat.');
}

function getScanTargets() {
  const timedModal = document.getElementById('timedModalBackdrop');
  if (timedModal && timedModal.classList.contains('open')) {
    return Array.from(timedModal.querySelectorAll('.timed-choice-btn, .timed-modal-actions .btn')).filter(function (el) {
      return el.offsetParent !== null && !el.disabled;
    });
  }

  const profMenu = document.getElementById('profileDropdownMenu');
  if (profMenu && profMenu.classList.contains('open')) {
    return Array.from(profMenu.querySelectorAll('.profile-chip')).filter(function (el) {
      return el.offsetParent !== null && !el.disabled;
    });
  }

  const activeSlide = document.querySelector('.slide.active');
  if (!activeSlide) return [];

  if (activeSlide.id === 'slide-touch-scene') {
    const sel = TOUCH_CFG.zoneSelector || '.body-zone, .animal-zone';
    return Array.from(activeSlide.querySelectorAll(sel));
  }

  if (activeSlide.id === 'slide-puzzle') {
    if (!pzSelectedPart) {
      return Array.from(activeSlide.querySelectorAll('.puzzle-piece-btn:not(.is-placed)')).filter(function (el) {
        return el.offsetParent !== null && !el.disabled;
      });
    }
    return Array.from(activeSlide.querySelectorAll('.puzzle-slot:not(.is-filled)')).filter(function (el) {
      const group = el.closest('.pz-slot-group');
      const hiddenSelf = window.getComputedStyle(el).display === 'none';
      const hiddenGroup = group && window.getComputedStyle(group).display === 'none';
      return !hiddenSelf && !hiddenGroup;
    });
  }

  if (activeSlide.id === 'slide-memory') {
    return Array.from(activeSlide.querySelectorAll('.memory-card:not(.is-matched):not(.is-flipped)')).filter(function (el) {
      return el.offsetParent !== null && !el.disabled;
    });
  }

  return Array.from(activeSlide.querySelectorAll('.option-card, .vocab-card, .cover-modes-grid .mode-card, .cover-actions .btn, #profileDropdownBtn')).filter(function (el) {
    return el.offsetParent !== null && !el.disabled;
  });
}

function clearScanFocus() {
  const prev = document.querySelectorAll('.scan-focus');
  for (let i = 0; i < prev.length; i++) prev[i].classList.remove('scan-focus');
}

function stopScanning() {
  if (scanTimer) { clearInterval(scanTimer); scanTimer = null; }
  scanIndex = -1;
  clearScanFocus();
}

function stepScan() {
  if (!scanEnabled) { stopScanning(); return; }
  const targets = getScanTargets();
  if (!targets.length) { clearScanFocus(); return; }
  clearScanFocus();
  scanIndex = (scanIndex + 1) % targets.length;
  const el = targets[scanIndex];
  el.classList.add('scan-focus');
  const aria = el.getAttribute('aria-label') || el.getAttribute('data-part') || '';
  if (aria && el.classList.contains('option-card') && voiceEnabled) {
    announceSR(aria);
  }
}

function startScanning() {
  stopScanning();
  if (!scanEnabled) return;
  stepScan();
  scanTimer = setInterval(stepScan, scanSpeedMs);
}

function triggerScanSelection() {
  if (!scanEnabled) return;
  const targets = getScanTargets();
  if (!targets.length || scanIndex < 0 || scanIndex >= targets.length) return;
  const el = targets[scanIndex];
  if (el) {
    if (typeof el.click === 'function') el.click();
    else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
}

function toggleScanning() {
  scanEnabled = !scanEnabled;
  savePrefs();
  applyPrefsToUI();
  if (scanEnabled) startScanning();
  else stopScanning();
}

function setScanSpeed(ms) {
  scanSpeedMs = ms;
  savePrefs();
  applyPrefsToUI();
  if (scanEnabled) startScanning();
}

function toggleColors() { colorHintsEnabled = !colorHintsEnabled; savePrefs(); applyPrefsToUI(); }
function toggleLabels() { labelsEnabled = !labelsEnabled; savePrefs(); applyPrefsToUI(); }
function toggleImages() { imagesEnabled = !imagesEnabled; if (!imagesEnabled && !labelsEnabled) labelsEnabled = true; savePrefs(); applyPrefsToUI(); }
function toggleVoice() { voiceEnabled = !voiceEnabled; if (!voiceEnabled) stopSpeech(); savePrefs(); applyPrefsToUI(); }
function toggleRate() { speechRate = speechRate < 0.85 ? NORMAL_SPEECH_RATE : SLOW_SPEECH_RATE; savePrefs(); applyPrefsToUI(); }
function toggleSfx() { sfxEnabled = !sfxEnabled; savePrefs(); applyPrefsToUI(); }
function toggleAutoAdvance() { autoAdvanceEnabled = !autoAdvanceEnabled; if (!autoAdvanceEnabled) clearPendingAdvance(); savePrefs(); applyPrefsToUI(); }
function toggleDyslexiaFont() { dyslexiaFontEnabled = !dyslexiaFontEnabled; savePrefs(); applyPrefsToUI(); }
function toggleSyllables() { syllablesEnabled = !syllablesEnabled; savePrefs(); applyPrefsToUI(); }
function toggleUppercase() { uppercaseEnabled = !uppercaseEnabled; savePrefs(); applyPrefsToUI(); }
function toggleMotion() { motionEnabled = !motionEnabled; savePrefs(); applyPrefsToUI(); }

function changeTextScale(delta) {
  textScale = Math.round(Math.min(1.4, Math.max(0.8, textScale + delta)) * 10) / 10;
  savePrefs();
  applyPrefsToUI();
}

function cycleBgMode() {
  if (bgMode === 'white') bgMode = 'soft';
  else if (bgMode === 'soft') bgMode = 'contrast';
  else bgMode = 'white';
  savePrefs();
  applyPrefsToUI();
}

function toggleA11yPanel(forceState) {
  const panel = document.getElementById('a11yPanel');
  const backdrop = document.getElementById('a11yBackdrop');
  const btn = document.getElementById('btnA11y');
  const isOpen = typeof forceState === 'boolean' ? forceState : !panel.classList.contains('open');
  panel.classList.toggle('open', isOpen);
  backdrop.classList.toggle('open', isOpen);
  btn.setAttribute('aria-expanded', String(isOpen));
  btn.classList.toggle('is-active', isOpen);
}

function toggleFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen().catch(function () {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  } catch (e) {}
}

document.addEventListener('click', function (e) {
  const wrap = document.querySelector('.profile-dropdown-wrap');
  const menu = document.getElementById('profileDropdownMenu');
  if (menu && menu.classList.contains('open') && wrap && !wrap.contains(e.target)) {
    toggleProfileDropdown(false);
  }
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    toggleA11yPanel(false);
    toggleProfileDropdown(false);
    closeTimedModal();
  }
  if (scanEnabled && (e.key === ' ' || e.key === 'Enter')) {
    const panelOpen = document.getElementById('a11yPanel').classList.contains('open');
    const diplomaOpen = document.getElementById('diplomaBackdrop').classList.contains('open');
    if (!panelOpen && !diplomaOpen) {
      e.preventDefault();
      triggerScanSelection();
      return;
    }
  }
  if (e.key === 'ArrowRight') nextSlide();
  if (e.key === 'ArrowLeft') prevSlide();
});

// === MINI-JOC: PUZZLE ===
const PUZZLE_DIFFICULTIES = PUZZLE_CFG.difficulties || { easy: [], normal: [], extra: [] };
const PUZZLE_COLORS = PUZZLE_CFG.colors || null;
const PUZZLE_SLOT_COLORS = PUZZLE_CFG.slotColors || PUZZLE_CFG.colors || null;
const PUZZLE_STROKES = PUZZLE_CFG.strokes || null;
let pzDifficulty = 'easy';
let pzSelectedPart = null;
let pzPlaced = new Set();

function openPuzzleGame() {
  toggleProfileDropdown(false);
  clearPendingAdvance();
  stopTimedLoop();
  stopSpeech();
  const slides = document.querySelectorAll('.slide');
  for (let i = 0; i < slides.length; i++) slides[i].classList.remove('active');
  const pzSlide = document.getElementById('slide-puzzle');
  if (pzSlide) pzSlide.classList.add('active');
  document.getElementById('progressText').textContent = '🧩';
  resetPuzzle();
  speakText(PUZZLE_CFG.introSpeech || 'Puzzle! Tria una peça i col·loca-la al seu lloc.');
  if (scanEnabled) setTimeout(startScanning, 320);
}

function setPuzzleDifficulty(diff) {
  pzDifficulty = diff;
  document.getElementById('pzDiffEasy').classList.toggle('is-active', diff === 'easy');
  document.getElementById('pzDiffNormal').classList.toggle('is-active', diff === 'normal');
  document.getElementById('pzDiffExtra').classList.toggle('is-active', diff === 'extra');
  resetPuzzle();
}

function resetPuzzle() {
  pzSelectedPart = null;
  pzPlaced = new Set();
  clearPuzzleStars();
  const parts = PUZZLE_DIFFICULTIES[pzDifficulty] || [];
  const allGroups = document.querySelectorAll('#pzSvgBoard .pz-slot-group');
  if (allGroups.length) {
    for (let i = 0; i < allGroups.length; i++) {
      const g = allGroups[i];
      const p = g.getAttribute('data-part');
      g.style.display = parts.indexOf(p) >= 0 ? '' : 'none';
    }
    const allSlots = document.querySelectorAll('#pzSvgBoard .puzzle-slot');
    for (let i = 0; i < allSlots.length; i++) {
      allSlots[i].classList.remove('is-filled', 'is-just-filled', 'is-wrong-slot', 'is-drag-over');
      allSlots[i].style.fill = '';
      allSlots[i].style.stroke = '';
    }
  } else {
    const allSlots = document.querySelectorAll('#pzSvgBoard .puzzle-slot');
    for (let i = 0; i < allSlots.length; i++) {
      const s = allSlots[i];
      const p = s.getAttribute('data-part');
      const active = parts.indexOf(p) >= 0;
      s.style.display = active ? '' : 'none';
      s.classList.remove('is-filled', 'is-just-filled', 'is-wrong-slot', 'is-drag-over');
      s.style.fill = '';
      s.style.stroke = '';
      s.removeAttribute('fill');
      s.removeAttribute('stroke');
    }
  }
  const arts = document.querySelectorAll('#pzSvgBoard .pz-art-layer');
  for (let i = 0; i < arts.length; i++) arts[i].classList.remove('is-visible');
  const hints = document.querySelectorAll('#pzSvgBoard .pz-slot-hint');
  for (let i = 0; i < hints.length; i++) hints[i].classList.remove('is-hidden');
  renderPuzzlePieces();
  updatePuzzleProgress(false);
  const fb = document.getElementById('pzFeedback');
  if (fb) {
    fb.style.color = '#0369a1';
    fb.textContent = PUZZLE_CFG.feedbackInit || 'Arrossega cada peça al seu lloc!';
  }
  if (scanEnabled) setTimeout(startScanning, 320);
}

function renderPuzzlePieces() {
  const grid = document.getElementById('pzPiecesGrid');
  if (!grid) return;
  const parts = shuffleArray((PUZZLE_DIFFICULTIES[pzDifficulty] || []).slice());
  grid.innerHTML = parts.map(function (key) {
    const meta = ITEM_META[key] || { label: key, color: '#0284c7' };
    const col = (PUZZLE_COLORS && PUZZLE_COLORS[key]) ? PUZZLE_COLORS[key] : meta.color;
    const placed = pzPlaced.has(key) ? ' is-placed' : '';
    const selected = pzSelectedPart === key ? ' is-selected' : '';
    return '<button type="button" class="puzzle-piece-btn' + placed + selected + '" data-pz-key="' + key + '" onpointerdown="startPuzzleDrag(event, \'' + key + '\')" onclick="selectPuzzlePiece(\'' + key + '\')">' +
      colorize(ITEM_SVGS[key], col) +
      '<span data-item-key="' + key + '">' + getDisplayLabel(key) + '</span>' +
    '</button>';
  }).join('');
}

function selectPuzzlePiece(key) {
  if (pzPlaced.has(key)) return;
  pzSelectedPart = key;
  const btns = document.querySelectorAll('.puzzle-piece-btn');
  for (let i = 0; i < btns.length; i++) {
    btns[i].classList.toggle('is-selected', btns[i].getAttribute('data-pz-key') === key);
  }
  const meta = ITEM_META[key];
  const fb = document.getElementById('pzFeedback');
  if (fb) {
    fb.style.color = '#0369a1';
    fb.textContent = 'Ara toca el lloc de: ' + (meta ? meta.label : key);
  }
  speakText(meta ? meta.label : key);
  if (scanEnabled) setTimeout(startScanning, 320);
}

function placePuzzlePiece(slotPart) {
  if (pzPlaced.has(slotPart)) return;
  const fb = document.getElementById('pzFeedback');
  if (!pzSelectedPart) {
    if (fb) {
      fb.style.color = '#b45309';
      fb.textContent = PUZZLE_CFG.feedbackSelectFirst || 'Primer tria una peça de la dreta!';
    }
    return;
  }
  const meta = ITEM_META[pzSelectedPart];
  if (pzSelectedPart === slotPart) {
    pzPlaced.add(slotPart);
    clearPuzzleStars();
    const slots = document.querySelectorAll('#pzSvgBoard .puzzle-slot[data-part="' + slotPart + '"]');
    if (PUZZLE_SLOT_COLORS) {
      const col = PUZZLE_SLOT_COLORS[slotPart] || '#22c55e';
      const strokeCol = (PUZZLE_STROKES && PUZZLE_STROKES[slotPart]) ? PUZZLE_STROKES[slotPart] : '#0f172a';
      for (let i = 0; i < slots.length; i++) {
        slots[i].classList.add('is-filled', 'is-just-filled');
        slots[i].style.fill = col;
        slots[i].style.stroke = strokeCol;
        spawnPuzzleStars(slots[i]);
      }
    } else {
      for (let i = 0; i < slots.length; i++) {
        slots[i].classList.add('is-filled', 'is-just-filled');
        spawnPuzzleStars(slots[i]);
      }
    }
    setTimeout(function () {
      for (let i = 0; i < slots.length; i++) slots[i].classList.remove('is-just-filled');
    }, 1400);
    const hintLayer = document.getElementById('pz-hint-' + slotPart);
    if (hintLayer) hintLayer.classList.add('is-hidden');
    const artLayer = document.getElementById('pz-art-' + slotPart);
    if (artLayer) artLayer.classList.add('is-visible');
    const pieceBtn = document.querySelector('.puzzle-piece-btn[data-pz-key="' + slotPart + '"]');
    if (pieceBtn) {
      pieceBtn.classList.remove('is-selected');
      pieceBtn.classList.add('is-placed');
    }
    pzSelectedPart = null;
    playSuccess();
    const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
    if (fb) {
      fb.style.color = '#15803d';
      fb.textContent = '✓ ' + praise + ' ' + (meta ? meta.label : slotPart);
    }
    speakText(praise + ' ' + (meta ? meta.label : slotPart));
    updatePuzzleProgress(true);
    if (scanEnabled) setTimeout(startScanning, 320);
  } else {
    playError();
    const wrongSlots = document.querySelectorAll('#pzSvgBoard .puzzle-slot[data-part="' + slotPart + '"]');
    for (let i = 0; i < wrongSlots.length; i++) wrongSlots[i].classList.add('is-wrong-slot');
    if (fb) {
      fb.style.color = '#dc2626';
      fb.textContent = 'Torna-ho a provar! Busca el lloc de: ' + (meta ? meta.label : pzSelectedPart);
    }
    speakText('Torna-ho a provar!');
    setTimeout(function () {
      for (let i = 0; i < wrongSlots.length; i++) wrongSlots[i].classList.remove('is-wrong-slot');
    }, 550);
  }
}

let pzDragState = null;
function startPuzzleDrag(ev, key) {
  if (pzPlaced.has(key) || (ev.button !== undefined && ev.button !== 0)) return;
  const meta = ITEM_META[key] || { label: key, color: '#0284c7' };
  const col = (PUZZLE_COLORS && PUZZLE_COLORS[key]) ? PUZZLE_COLORS[key] : meta.color;
  const startX = ev.clientX;
  const startY = ev.clientY;
  let dragging = false;
  let ghost = null;

  function createGhost(x, y) {
    ghost = document.createElement('div');
    ghost.className = 'puzzle-drag-ghost';
    ghost.innerHTML = colorize(ITEM_SVGS[key], col) +
      '<div style="font-size:0.78rem;font-weight:900;color:#0f172a;line-height:1;">' + getDisplayLabel(key) + '</div>';
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
    document.body.appendChild(ghost);
  }

  function clearDragHighlights() {
    const overs = document.querySelectorAll('#pzSvgBoard .puzzle-slot.is-drag-over');
    for (let i = 0; i < overs.length; i++) overs[i].classList.remove('is-drag-over');
  }

  function onMove(e) {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragging && Math.hypot(dx, dy) > 8) {
      dragging = true;
      pzSelectedPart = key;
      const btns = document.querySelectorAll('.puzzle-piece-btn');
      for (let i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('is-selected', btns[i].getAttribute('data-pz-key') === key);
      }
      createGhost(e.clientX, e.clientY);
    }
    if (dragging && ghost) {
      e.preventDefault();
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
      clearDragHighlights();
      const elBelow = document.elementFromPoint(e.clientX, e.clientY);
      if (elBelow && elBelow.classList && elBelow.classList.contains('puzzle-slot')) {
        const p = elBelow.getAttribute('data-part');
        if (p && !pzPlaced.has(p)) {
          const matchSlots = document.querySelectorAll('#pzSvgBoard .puzzle-slot[data-part="' + p + '"]');
          for (let i = 0; i < matchSlots.length; i++) matchSlots[i].classList.add('is-drag-over');
        }
      }
    }
  }

  function onUp(e) {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    clearDragHighlights();
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    if (dragging) {
      const elBelow = document.elementFromPoint(e.clientX, e.clientY);
      if (elBelow && elBelow.classList && elBelow.classList.contains('puzzle-slot')) {
        const slotPart = elBelow.getAttribute('data-part');
        if (slotPart) placePuzzlePiece(slotPart);
      }
    }
    pzDragState = null;
  }

  pzDragState = { key: key };
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function updatePuzzleProgress(jump) {
  const total = (PUZZLE_DIFFICULTIES[pzDifficulty] || []).length;
  const done = pzPlaced.size;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const prog = document.getElementById('pzProgress');
  if (prog) prog.textContent = done + ' / ' + total;
  const fill = document.getElementById('pzEnergyFill');
  if (fill) fill.style.width = pct + '%';
  const lbl = document.getElementById('pzEnergyLabel');
  if (lbl) lbl.textContent = done + ' / ' + total;
  const mascot = document.getElementById('pzMascot');
  if (mascot) {
    mascot.innerHTML = getEnergyAvatarHtml(pct);
    if (jump && motionEnabled) {
      mascot.classList.remove('is-jumping');
      void mascot.offsetWidth;
      mascot.classList.add('is-jumping');
    }
  }
  if (total > 0 && done === total) {
    playFanfare();
    const fb = document.getElementById('pzFeedback');
    if (fb) {
      fb.style.color = '#15803d';
      fb.textContent = PUZZLE_CFG.doneText || '🎉 Enhorabona! Has completat el puzzle!';
    }
    speakText(PUZZLE_CFG.doneSpeech || 'Enhorabona! Has completat el puzzle!');
  }
}

// === MINI-JOC: MEMÒRIA (MEMORY) ===
const MEMORY_LEVELS = CFG.memoryLevels || { easy: [], normal: [], extra: [] };
let memDifficulty = 'easy';
let memMode = 'img-img'; // 'img-img' | 'img-word'
let memCards = [];
let memFlipped = [];
let memMatchedCount = 0;
let memBusy = false;

function openMemoryGame() {
  toggleProfileDropdown(false);
  stopTimedLoop();
  clearPendingAdvance();
  stopSpeech();
  const slides = document.querySelectorAll('.slide');
  for (let i = 0; i < slides.length; i++) slides[i].classList.remove('active');
  const memSlide = document.getElementById('slide-memory');
  if (memSlide) memSlide.classList.add('active');
  document.getElementById('progressText').textContent = '🃏';
  resetMemoryGame();
  speakText('Joc de memòria! Toca dues cartes per trobar les parelles.');
  if (scanEnabled) setTimeout(startScanning, 320);
}

function setMemoryDifficulty(diff) {
  if (!MEMORY_LEVELS[diff]) return;
  memDifficulty = diff;
  document.getElementById('memDiffEasy').classList.toggle('is-active', diff === 'easy');
  document.getElementById('memDiffNormal').classList.toggle('is-active', diff === 'normal');
  document.getElementById('memDiffExtra').classList.toggle('is-active', diff === 'extra');
  resetMemoryGame();
}

function setMemoryMode(mode) {
  memMode = mode;
  document.getElementById('memModeImgImg').classList.toggle('is-active', mode === 'img-img');
  document.getElementById('memModeImgWord').classList.toggle('is-active', mode === 'img-word');
  resetMemoryGame();
}

function resetMemoryGame() {
  memFlipped = [];
  memMatchedCount = 0;
  memBusy = false;
  const keys = MEMORY_LEVELS[memDifficulty];
  const deck = [];
  keys.forEach(function (key) {
    deck.push({ key: key, kind: 'img', matched: false });
    deck.push({ key: key, kind: memMode === 'img-word' ? 'word' : 'img', matched: false });
  });
  memCards = shuffleArray(deck);
  renderMemoryGrid();
  updateMemoryProgress(false);
  const fb = document.getElementById('memFeedback');
  if (fb) {
    fb.style.color = '#0369a1';
    fb.textContent = 'Troba les parelles!';
  }
  if (scanEnabled) setTimeout(startScanning, 320);
}

function renderMemoryGrid() {
  const grid = document.getElementById('memGrid');
  if (!grid) return;
  grid.className = 'memory-grid lvl-' + memDifficulty;
  grid.innerHTML = memCards.map(function (card, idx) {
    const meta = ITEM_META[card.key] || { label: card.key, color: '#0284c7' };
    const frontContent = card.kind === 'word'
      ? '<span class="memory-card-word" data-item-key="' + card.key + '">' + getDisplayLabel(card.key) + '</span>'
      : colorize(ITEM_SVGS[card.key], meta.color);
    return '<button type="button" class="memory-card" id="memCard-' + idx + '" aria-label="Carta ' + (idx + 1) + '" onclick="flipMemoryCard(' + idx + ')">' +
      '<div class="memory-card-inner">' +
        '<div class="memory-card-face memory-card-back" aria-hidden="true">?</div>' +
        '<div class="memory-card-face memory-card-front">' + frontContent + '</div>' +
      '</div>' +
    '</button>';
  }).join('');
}

function flipMemoryCard(idx) {
  if (memBusy) return;
  const card = memCards[idx];
  if (!card || card.matched) return;
  if (memFlipped.indexOf(idx) >= 0) return;

  const el = document.getElementById('memCard-' + idx);
  if (el) el.classList.add('is-flipped');
  const meta = ITEM_META[card.key];
  speakText(meta ? meta.label : card.key);
  memFlipped.push(idx);

  if (memFlipped.length === 1 && scanEnabled) {
    setTimeout(startScanning, 220);
  }

  if (memFlipped.length === 2) {
    memBusy = true;
    const i1 = memFlipped[0];
    const i2 = memFlipped[1];
    const c1 = memCards[i1];
    const c2 = memCards[i2];
    const el1 = document.getElementById('memCard-' + i1);
    const el2 = document.getElementById('memCard-' + i2);
    const fb = document.getElementById('memFeedback');

    if (c1.key === c2.key) {
      c1.matched = true;
      c2.matched = true;
      memMatchedCount++;
      if (el1) {
        el1.classList.add('is-matched', 'is-just-matched');
        spawnStarBurst(el1);
      }
      if (el2) {
        el2.classList.add('is-matched', 'is-just-matched');
        spawnStarBurst(el2);
      }
      setTimeout(function () {
        if (el1) el1.classList.remove('is-just-matched');
        if (el2) el2.classList.remove('is-just-matched');
      }, 1500);
      playSuccess();
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      if (fb) {
        fb.style.color = '#15803d';
        fb.textContent = '✓ ' + praise + ' ' + (meta ? meta.label : c1.key) + '!';
      }
      speakText(praise + ' ' + (meta ? meta.label : c1.key));
      memFlipped = [];
      memBusy = false;
      updateMemoryProgress(true);
      if (scanEnabled) setTimeout(startScanning, 250);
    } else {
      if (el1) el1.classList.add('is-mismatch');
      if (el2) el2.classList.add('is-mismatch');
      playError();
      if (fb) {
        fb.style.color = '#dc2626';
        fb.textContent = 'No són iguals, torna-ho a provar!';
      }
      setTimeout(function () {
        if (el1) el1.classList.remove('is-flipped', 'is-mismatch');
        if (el2) el2.classList.remove('is-flipped', 'is-mismatch');
        memFlipped = [];
        memBusy = false;
        if (scanEnabled) setTimeout(startScanning, 250);
      }, 950);
    }
  }
}

function updateMemoryProgress(jump) {
  const total = MEMORY_LEVELS[memDifficulty].length;
  const done = memMatchedCount;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const prog = document.getElementById('memProgress');
  if (prog) prog.textContent = done + ' / ' + total;
  const fill = document.getElementById('memEnergyFill');
  if (fill) fill.style.width = pct + '%';
  const lbl = document.getElementById('memEnergyLabel');
  if (lbl) lbl.textContent = done + ' / ' + total + ' parelles';
  const mascot = document.getElementById('memMascot');
  if (mascot) {
    mascot.innerHTML = getEnergyAvatarHtml(pct);
    if (jump && motionEnabled) {
      mascot.classList.remove('is-jumping');
      void mascot.offsetWidth;
      mascot.classList.add('is-jumping');
    }
  }
  if (done === total) {
    playFanfare();
    const fb = document.getElementById('memFeedback');
    if (fb) {
      fb.style.color = '#15803d';
      fb.textContent = '🎉 Enhorabona! Has trobat totes les parelles!';
    }
    speakText('Enhorabona! Has trobat totes les parelles!');
  }
}

function injectTeacherLockButton() {
  if (document.getElementById('btnTeacherLock')) return;
  const groups = document.querySelectorAll('.nav-bar .nav-group');
  const targetGroup = groups[groups.length - 1] || document.querySelector('.nav-bar');
  if (!targetGroup) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btnTeacherLock';
  btn.className = 'nav-btn teacher-lock-btn';
  btn.title = 'Bloquejar barra d’eines (mode sense distraccions)';
  btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<span class="lock-progress" aria-hidden="true"></span><span class="lock-label">🔓 Docent</span>';
  targetGroup.appendChild(btn);

  let holdTimer = null;

  function setLockedState(locked) {
    teacherLocked = locked;
    document.body.classList.toggle('teacher-locked', locked);
    btn.classList.remove('is-holding');
    btn.setAttribute('aria-pressed', String(locked));
    const lbl = btn.querySelector('.lock-label');
    if (lbl) lbl.textContent = locked ? '🔒 Mantenir 2s' : '🔓 Docent';
    if (locked) {
      toggleA11yPanel(false);
      toggleProfileDropdown(false);
      closeTimedModal();
      announceSR('Mode sense distraccions activat.');
    } else {
      playTone(660, getAudioCtx() ? getAudioCtx().currentTime : 0, 0.12, 'sine', 0.14);
      announceSR('Barra d’eines desbloquejada.');
    }
  }

  function cancelHold() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    btn.classList.remove('is-holding');
  }

  btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  btn.addEventListener('click', function () {
    if (!teacherLocked) setLockedState(true);
  });

  btn.addEventListener('pointerdown', function () {
    if (!teacherLocked) return;
    cancelHold();
    btn.classList.add('is-holding');
    holdTimer = setTimeout(function () {
      holdTimer = null;
      setLockedState(false);
    }, 2000);
  });

  btn.addEventListener('pointerup', cancelHold);
  btn.addEventListener('pointerleave', cancelHold);
  btn.addEventListener('pointercancel', cancelHold);
}

loadPrefs();
buildActiveSlides(null);
renderAllSlides();
applyPrefsToUI();
updateView(false);
injectTeacherLockButton();

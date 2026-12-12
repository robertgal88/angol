const APP_VERSION = "v7.0";
const EXEC_ID = "AKfycbwOhAlQWJqKx6oUcU8jACls_7veu1BMiATvpD3em72WnlB2po5EjPAG9XowWUFGaxQ";
const API_URL = "https://script.google.com/macros/s/AKfycbwOhAlQWJqKx6oUcU8jACls_7veu1BMiATvpD3em72WnlB2po5EjPAG9XowWUFGaxQ/exec";

let ALL = [], POOL = [], LIST = [], FAILED = [], IDX = 0, VALID = [], TRIES = 0;
let CUR_FOR = "", CUR_EX_FOR = "", CUR_EX_FULL = "", FOR_FIRST = true, IS_SOLVED = false, IS_RETRY = false, JUST_CHECKED = false;
let RECALL_TARGET = 5;
let RECALL_FOUND = [];
let AVAILABLE_VOICES = [];
let SELECTED_VOICE_URI = localStorage.getItem('lang_trainer_voice') || "";
let LEARN_STEP = 1;

window.onload = () => {
  const verEl = document.getElementById('app-version');
  if (verEl) verEl.textContent = "Version: " + APP_VERSION;
  const saved = localStorage.getItem('lang_trainer_user');
  if (saved) {
    CURRENT_USER = JSON.parse(saved);
    initAppAfterLogin();
  }
};

async function loadData() {
  document.getElementById('front').textContent = "Loading...";
  try {
    const res = await fetch(`${API_URL}?action=getWords&lang=${encodeURIComponent(CURRENT_LANG)}&t=${Date.now()}`);
    ALL = await res.json();
    updateTopicDropdowns();
    filterWords();
    renderManageList();
  } catch (e) {
    document.getElementById('front').textContent = "Error connecting to sheet!";
  }
}

function normalize(str) {
  return String(str).toLowerCase().replace(/\([^)]*\)/g, '').replace(/[.,!?;:'"„”\-…–—]/g, '').replace(/\s+/g, ' ').trim();
}

function updateTopicDropdowns() {
  const t = getUI();
  const sel = document.getElementById('topic'), dl = document.getElementById('tema-list'), curVal = sel.value;
  sel.innerHTML = `<option value="test">${t.topicTest}</option><option value="all">${t.topicAll}</option>`;
  dl.innerHTML = "";
  [...new Set(ALL.map(x => x.topic))].forEach(topicName => {
    const o = document.createElement('option'); o.value = topicName; o.textContent = "📁 " + topicName; sel.appendChild(o);
    const dOpt = document.createElement('option'); dOpt.value = topicName; dl.appendChild(dOpt);
  });
  if ([...sel.options].some(o => o.value === curVal)) sel.value = curVal;
}

function switchMode() {
  const m = document.getElementById('mode').value;
  if (m === 'manage') {
    document.getElementById('study-view').classList.add('hidden');
    document.getElementById('study-filters').classList.add('hidden');
    document.getElementById('manage-view').classList.remove('hidden');
    renderManageList();
  } else {
    document.getElementById('manage-view').classList.add('hidden');
    document.getElementById('study-view').classList.remove('hidden');
    document.getElementById('study-filters').classList.remove('hidden');
    filterWords();
  }
}

async function addNewWord() {
  const foreign = document.getElementById('new-en').value.trim(), hu = document.getElementById('new-hu').value.trim();
  const topic = document.getElementById('new-tema').value.trim() || "General";
  const exForeign = document.getElementById('new-ex-en').value.trim(), exHu = document.getElementById('new-ex-hu').value.trim();
  const test = document.getElementById('new-dolg').checked;
  const msg = document.getElementById('add-msg'), btn = document.getElementById('btn-add');
  if (!foreign || !hu) { msg.textContent = "⚠️ Both words are required!"; msg.className = "msg err"; return; }
  btn.disabled = true; btn.textContent = "Saving...";
  try {
    await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "add", lang: CURRENT_LANG, foreign, hu, topic, test, exForeign, exHu }) });
    document.getElementById('new-en').value = ""; document.getElementById('new-hu').value = "";
    document.getElementById('new-ex-en').value = ""; document.getElementById('new-ex-hu').value = "";
    msg.textContent = "✅ Saved to Google Sheet!"; msg.className = "msg ok";
    await loadData();
  } catch (e) { msg.textContent = "❌ Error saving!"; msg.className = "msg err"; }
  btn.disabled = false; btn.textContent = "Save to Sheet";
}

function renderManageList() {
  const q = document.getElementById('search-word').value.trim().toLowerCase();
  const filterSelect = document.getElementById('manage-filter');
  const filterMode = filterSelect ? filterSelect.value : 'newest';
  const container = document.getElementById('manage-list'); container.innerHTML = "";
  const testCount = ALL.filter(w => w.test).length;
  const optDolg = document.getElementById('opt-dolg-count');
  if (optDolg) optDolg.textContent = `🔥 Selected for Test (X) – ${testCount}`;
  let filtered = ALL.filter(w => w.foreign.toLowerCase().includes(q) || w.hu.toLowerCase().includes(q) || w.topic.toLowerCase().includes(q));
  if (filterMode === 'dolgozat') { filtered = filtered.filter(w => w.test); filtered.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0) || b.row - a.row); }
  else if (filterMode === 'newest') filtered.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0) || b.row - a.row);
  else filtered.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0) || a.row - b.row);
  const limit = (q || filterMode === 'dolgozat') ? filtered.length : 80;
  filtered.slice(0, limit).forEach(w => {
    const div = document.createElement('div'); div.className = 'm-item';
    const dateStr = w.timestamp ? new Date(w.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + " • " : "";
    div.innerHTML = `<div class="m-info"><strong>${w.foreign}</strong> – ${w.hu}<br><span class="m-tag">${dateStr}${w.topic}</span></div>`;
    const btn = document.createElement('button'); btn.className = `toggle-btn ${w.test ? 'toggle-on' : 'toggle-off'}`;
    btn.textContent = w.test ? "🔥 Test (X)" : "Not selected"; btn.onclick = () => toggleTest(w, btn);
    div.appendChild(btn); container.appendChild(div);
  });
}

async function toggleTest(w, btn) {
  const newState = !w.test; btn.disabled = true; btn.textContent = "Saving...";
  try {
    await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "toggle", lang: CURRENT_LANG, row: w.row, foreign: w.foreign, test: newState }) });
    w.test = newState; renderManageList();
  } catch (e) { btn.textContent = "Error!"; }
  btn.disabled = false;
}

function getVoiceScore(voice) {
  const name = voice.name.toLowerCase();
  let score = 0;
  if (name.includes('natural')) score += 100;
  if (name.includes('online')) score += 80;
  if (name.includes('google')) score += 70;
  if (name.includes('premium') || name.includes('enhanced')) score += 60;
  if (!voice.localService) score += 20;
  return score;
}

function populateVoices() {
  if (!('speechSynthesis' in window)) return;
  const targetPrefix = getUI().langCode.split('-')[0].toLowerCase();
  const allVoices = window.speechSynthesis.getVoices();
  if (!allVoices.length) return;

  AVAILABLE_VOICES = allVoices
    .filter(v => v.lang.toLowerCase().startsWith(targetPrefix))
    .sort((a, b) => getVoiceScore(b) - getVoiceScore(a));

  const sel = document.getElementById('voice-select');
  if (!sel) return;

  sel.innerHTML = `<option value="">✨ Auto (Best Voice)</option>`;
  AVAILABLE_VOICES.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI;
    const isHighQuality = getVoiceScore(v) >= 60 ? "🌟 " : "";
    opt.textContent = `🗣️ ${isHighQuality}${v.name} (${v.lang})`;
    sel.appendChild(opt);
  });

  if (SELECTED_VOICE_URI && AVAILABLE_VOICES.some(v => v.voiceURI === SELECTED_VOICE_URI)) {
    sel.value = SELECTED_VOICE_URI;
  } else {
    sel.value = "";
  }
}

function saveSelectedVoice() {
  const sel = document.getElementById('voice-select');
  if (!sel) return;
  SELECTED_VOICE_URI = sel.value;
  localStorage.setItem('lang_trainer_voice', SELECTED_VOICE_URI);
  if (CUR_FOR) sayWord(1.0);
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = populateVoices;
}

function speak(txt, rate) {
  if (!txt || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  if (!AVAILABLE_VOICES.length) populateVoices();

  const u = new SpeechSynthesisUtterance(txt);
  u.lang = getUI().langCode;
  u.rate = rate;

  let chosenVoice = null;
  if (SELECTED_VOICE_URI) {
    chosenVoice = AVAILABLE_VOICES.find(v => v.voiceURI === SELECTED_VOICE_URI);
  }
  if (!chosenVoice && AVAILABLE_VOICES.length > 0) {
    chosenVoice = AVAILABLE_VOICES[0];
  }
  if (chosenVoice) {
    u.voice = chosenVoice;
    u.lang = chosenVoice.lang;
  }

  window.speechSynthesis.speak(u);
}

function sayWord(r) { if (CUR_FOR) speak(CUR_FOR, r === 0.6 ? 0.45 : r); }
function sayEx(rate = 0.85) { if (CUR_EX_FOR) speak(CUR_EX_FOR.split('\n').map(l => l.trim()).filter(Boolean).join('. '), rate); }


function filterWords() {
  const v = document.getElementById('topic').value;
  const mode = document.getElementById('mode').value;
  POOL = v === 'all' ? [...ALL] : (v === 'test' ? ALL.filter(w => w.test) : ALL.filter(w => w.topic === v));
  if (mode === 'plural') POOL = POOL.filter(w => w.plural && w.plural.length > 0);
  if (mode === 'article') POOL = POOL.filter(w => w.article && w.article.length > 0);
  LIST = [...POOL].sort(() => Math.random() - 0.5);
  LEARN_STEP = 1;
  FAILED = []; IS_RETRY = false; IDX = 0; render();
}

function getMatches(w, forFirst) {
  const sKey = forFirst ? 'foreign' : 'hu', prompt = w[sKey].trim().toLowerCase();
  return ALL.filter(x => x[sKey].trim().toLowerCase() === prompt);
}

function formatExamples(rows) {
  const forList = [], fullList = [];
  rows.forEach(r => {
    if (r.exForeign) { forList.push(r.exForeign); fullList.push(r.exHu ? `${r.exForeign}\n(${r.exHu})` : r.exForeign); }
    else if (r.exHu) fullList.push(r.exHu);
  });
  CUR_EX_FOR = [...new Set(forList)].join("\n\n"); CUR_EX_FULL = [...new Set(fullList)].join("\n\n");
}

function updateExampleDisplay() { document.getElementById('ex-text').textContent = (IS_SOLVED ? CUR_EX_FULL : CUR_EX_FOR) || getUI().noExample; }
function addFailed(w) { if (!FAILED.some(f => f.foreign === w.foreign && f.hu === w.hu)) FAILED.push(w); }

function buildQuiz(w, isVoiceMode = false) {
  const qBox = document.getElementById('quiz-box'); qBox.innerHTML = "";
  const tKey = FOR_FIRST ? 'hu' : 'foreign', correctChoice = w[tKey].split(/[,/]/)[0].trim();
  const validLower = VALID.map(v => normalize(v));
  let sameCat = POOL.filter(item => item.topic === w.topic);
  if (sameCat.length < 4) sameCat = [...POOL];
  let distractors = [];
  sameCat.forEach(item => {
    const c = item[tKey].split(/[,/]/)[0].trim();
    if (c && !validLower.includes(normalize(c)) && !distractors.includes(c)) distractors.push(c);
  });
  distractors.sort(() => Math.random() - 0.5);
  [correctChoice, ...distractors.slice(0, 3)].sort(() => Math.random() - 0.5).forEach(opt => {
    const btn = document.createElement('button'); btn.className = 'q-opt'; btn.textContent = opt;
    if (isVoiceMode) { btn.style.cursor = "default"; btn.style.pointerEvents = "none"; }
    else btn.onclick = () => checkQuiz(btn, opt);
    qBox.appendChild(btn);
  });
}

function checkQuiz(btn, chosen) {
  const t = getUI(), fb = document.getElementById('feedback'), isRight = VALID.some(v => normalize(v) === normalize(chosen));
  const allBtns = document.querySelectorAll('.q-opt'); allBtns.forEach(b => b.disabled = true);
  if (isRight) {
    btn.classList.add('correct'); applySpecificRow(chosen);
    fb.textContent = VALID.length > 1 ? `${t.correctMulti} (${VALID.join(" / ")})` : t.correctMsg; fb.className = "msg ok";
  } else {
    btn.classList.add('wrong');
    allBtns.forEach(b => { if (VALID.some(v => normalize(v) === normalize(b.textContent))) b.classList.add('correct'); });
    fb.textContent = t.wrongQuiz; fb.className = "msg err"; addFailed(LIST[IDX]);
  }
  finishCard();
}

function applySpecificRow(chosen) {
  const cleanChosen = normalize(chosen), matches = getMatches(LIST[IDX], FOR_FIRST), tKey = FOR_FIRST ? 'hu' : 'foreign';
  const row = matches.find(r => r[tKey].split(/[,/]/).some(s => normalize(s) === cleanChosen));
  if (row) { CUR_FOR = row.foreign; formatExamples([row]); }
}

function changeRecallTarget(val) {
  RECALL_TARGET = parseInt(val, 10) || 5;
  render();
}

function render() {
  const t = getUI(), f = document.getElementById('front'), b = document.getElementById('back'), exBox = document.getElementById('ex-box');
  const typeBox = document.getElementById('type-box'), quizBox = document.getElementById('quiz-box'), voiceBox = document.getElementById('voice-box');
  const inp = document.getElementById('ans-input'), fb = document.getElementById('feedback'), mode = document.getElementById('mode').value, audioBar = document.getElementById('audio-bar');
  b.classList.add('hidden'); typeBox.classList.add('hidden'); quizBox.classList.add('hidden'); voiceBox.classList.add('hidden');
  document.getElementById('btn-show').classList.add('hidden'); document.getElementById('btn-next').classList.add('hidden');
  document.getElementById('heard-text').textContent = "";
  fb.textContent = ""; fb.className = "msg"; inp.value = ""; inp.disabled = false; document.getElementById('btn-check').disabled = false;
  TRIES = 0; IS_SOLVED = false;
  if (!LIST.length) { f.textContent = t.noWords; audioBar.classList.add('hidden'); exBox.classList.add('hidden'); document.getElementById('badge').textContent = "-"; document.getElementById('count').textContent = "0 / 0"; return; }

  if (mode === 'recall') {
    FOR_FIRST = true;
    RECALL_FOUND = [];
    CUR_FOR = "";
    CUR_EX_FOR = "";
    CUR_EX_FULL = "";
    const maxAvailable = POOL.length;
    const effectiveTarget = Math.min(RECALL_TARGET, maxAvailable);

    audioBar.classList.add('hidden');
    exBox.classList.add('hidden');
    typeBox.classList.remove('hidden');
    document.getElementById('btn-show').classList.remove('hidden');

    f.innerHTML = `
      <div class="recall-controls">
        <span>${t.recallTargetLabel}</span>
        <select id="recall-count-sel" onchange="changeRecallTarget(this.value)">
          ${[3, 4, 5, 8, 10].map(n => `<option value="${n}" ${n === RECALL_TARGET ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
      </div>
      <div style="font-size:1.25rem;">${t.recallPrompt.replace('{n}', effectiveTarget)}</div>
      <div id="recall-chips" class="recall-chips"></div>
    `;

    document.getElementById('badge').textContent = document.getElementById('topic').options[document.getElementById('topic').selectedIndex].text;
    document.getElementById('count').textContent = `0 / ${effectiveTarget} (Pool: ${maxAvailable})`;
    setTimeout(() => inp.focus(), 100);
    return;
  }

    if (mode === 'learn') {
    const w = LIST[IDX];
    const matches = getMatches(w, true);
    let ans = [];
    matches.forEach(r => ans.push(...r.hu.split(/[,/]/).map(s => s.trim()).filter(Boolean)));
    const huText = [...new Set(ans)].join(" / ");

    CUR_FOR = w.foreign;
    formatExamples(matches);
    document.getElementById('count').textContent = `${IDX + 1} / ${LIST.length}`;

    if (LEARN_STEP === 1) {
      FOR_FIRST = true;
      IS_SOLVED = true;
      updateExampleDisplay();
      document.getElementById('badge').textContent = `${t.learnStep1} • ${w.topic}`;
      f.textContent = w.foreign;
      b.textContent = huText;
      b.classList.remove('hidden');
      audioBar.classList.remove('hidden');
      if (CUR_EX_FULL) exBox.classList.remove('hidden');
      const nextBtn = document.getElementById('btn-next');
      nextBtn.textContent = t.learnToWrite;
      nextBtn.classList.remove('hidden');
      setTimeout(() => sayWord(1.0), 200);
      return;
    }

    if (LEARN_STEP === 2) {
      FOR_FIRST = false;
      IS_SOLVED = false;
      VALID = w.foreign.split(/[,/]/).map(s => s.trim()).filter(Boolean);
      document.getElementById('badge').textContent = `${t.learnStep2} • ${w.topic}`;
      f.textContent = huText;
      b.textContent = VALID.join(" / ");
      audioBar.classList.remove('hidden');
      typeBox.classList.remove('hidden');
      setTimeout(() => inp.focus(), 100);
      return;
    }

    if (LEARN_STEP === 3) {
      FOR_FIRST = true;
      IS_SOLVED = true;
      VALID = w.foreign.split(/[,/]/).map(s => s.trim()).filter(Boolean);
      document.getElementById('badge').textContent = `${t.learnStep3} • ${w.topic}`;
      f.textContent = w.foreign;
      b.textContent = huText;
      b.classList.remove('hidden');
      audioBar.classList.remove('hidden');
      voiceBox.classList.remove('hidden');
      return;
    }
  }
  
  const w = LIST[IDX], d = document.getElementById('dir').value;
  FOR_FIRST = d === 'en-hu' || (d === 'random' && Math.random() < 0.5);
  f.textContent = FOR_FIRST ? w.foreign : w.hu;
  const matches = getMatches(w, FOR_FIRST), tKey = FOR_FIRST ? 'hu' : 'foreign';
  let ans = []; matches.forEach(r => ans.push(...r[tKey].split(/[,/]/).map(s => s.trim()).filter(Boolean)));
  VALID = [...new Set(ans)]; b.textContent = VALID.join(" / ");
  CUR_FOR = [...new Set(matches.map(m => m.foreign))].join(", "); formatExamples(matches); updateExampleDisplay();
  if (FOR_FIRST) { audioBar.classList.remove('hidden'); if (CUR_EX_FOR) exBox.classList.remove('hidden'); else exBox.classList.add('hidden'); }
  else { audioBar.classList.add('hidden'); exBox.classList.add('hidden'); }
  document.getElementById('badge').textContent = (IS_RETRY ? `${t.retryBadge} • ` : "") + w.topic;
  document.getElementById('count').textContent = `${IDX + 1} / ${LIST.length}` + (FAILED.length ? ` (${t.toReview}: ${FAILED.length})` : "");

  if (mode === 'plural') {
    FOR_FIRST = true;
    const pluralAns = w.plural;
    f.textContent = `${w.foreign} (${w.hu}) ➔ ?`;
    VALID = pluralAns.split(/[,/]/).map(s => s.trim()).filter(Boolean);
    b.textContent = VALID.join(" / ");
    CUR_FOR = VALID[0];
    audioBar.classList.remove('hidden');
    exBox.classList.add('hidden');
    typeBox.classList.remove('hidden');
    setTimeout(() => inp.focus(), 100);
    return;
  }

  if (mode === 'article') {
    FOR_FIRST = true;
    f.textContent = `___ ${w.foreign} (${w.hu})`;
    audioBar.classList.add('hidden');
    exBox.classList.add('hidden');
    buildArticleQuiz(w);
    return;
  }

  if (mode === 'type') { typeBox.classList.remove('hidden'); setTimeout(() => inp.focus(), 100); }
  else if (mode === 'quiz') { quizBox.classList.remove('hidden'); buildQuiz(w, false); }
  else if (mode === 'quiz-voice') { quizBox.classList.remove('hidden'); voiceBox.classList.remove('hidden'); buildQuiz(w, true); }
  else if (mode === 'voice') { voiceBox.classList.remove('hidden'); }
  else document.getElementById('btn-show').classList.remove('hidden');
}

function checkAns() {
  const t = getUI(), inp = document.getElementById('ans-input'), fb = document.getElementById('feedback');
  const rawUser = inp.value.trim(), cleanUser = normalize(rawUser);
  if (!cleanUser) return;

  if (document.getElementById('mode').value === 'recall') {
    JUST_CHECKED = true;
    setTimeout(() => { JUST_CHECKED = false; }, 150);

    const effectiveTarget = Math.min(RECALL_TARGET, POOL.length);
    const entries = rawUser.split(/[,;\n]+/).map(s => normalize(s)).filter(Boolean);
    if (!entries.length) return;

    const chips = document.getElementById('recall-chips');
    let newlyAdded = [];
    let notFound = [];
    let duplicates = [];

    entries.forEach(cleanItem => {
      if (RECALL_FOUND.length >= effectiveTarget) return;

      const already = RECALL_FOUND.some(item => normalize(item.foreign) === cleanItem);
      if (already) {
        duplicates.push(cleanItem);
        return;
      }

      const foundWord = POOL.find(w =>
        w.foreign.split(/[,/]/).some(part => normalize(part) === cleanItem) ||
        normalize(w.foreign) === cleanItem
      );

      if (foundWord) {
        RECALL_FOUND.push(foundWord);
        newlyAdded.push(foundWord);

        const chip = document.createElement('span');
        chip.className = 'r-chip';
        chip.textContent = `✅ ${foundWord.foreign} (${foundWord.hu})`;
        chips.appendChild(chip);
      } else {
        notFound.push(cleanItem);
      }
    });

    document.getElementById('count').textContent = `${RECALL_FOUND.length} / ${effectiveTarget} (Pool: ${POOL.length})`;

    if (newlyAdded.length > 0) {
      CUR_FOR = newlyAdded.map(w => w.foreign).join(", ");
      sayWord(1.0);
    }

    if (RECALL_FOUND.length >= effectiveTarget) {
      inp.value = "";
      fb.textContent = t.recallSuccess.replace('{n}', effectiveTarget);
      fb.className = "msg ok";
      document.getElementById('btn-show').classList.add('hidden');
      finishCard();
    } else if (notFound.length > 0) {
      inp.value = notFound.join(", ");
      fb.textContent = `${t.recallNotInTopic} (${notFound.join(", ")})`;
      fb.className = "msg err";
      inp.select();
    } else if (duplicates.length > 0 && newlyAdded.length === 0) {
      inp.value = "";
      fb.textContent = t.recallAlreadyFound;
      fb.className = "msg err";
      inp.focus();
    } else {
      inp.value = "";
      fb.textContent = `${t.correctMsg} (${RECALL_FOUND.length}/${effectiveTarget})`;
      fb.className = "msg ok";
      inp.focus();
    }
    return;
  }

  const matched = VALID.find(a => normalize(a) === cleanUser || a.toLowerCase() === rawUser.toLowerCase());
  if (matched) {
    applySpecificRow(matched);
    const fullAnswerText = VALID.join(" / ");
    fb.textContent = (VALID.length > 1 || matched.toLowerCase() !== rawUser.toLowerCase()) ? `${t.correctMulti} (${fullAnswerText})` : t.correctMsg;
    fb.className = "msg ok"; finishCard();
  } else {
    if (cleanUser.length === 1 && !VALID.some(a => normalize(a).length === 1)) { fb.textContent = t.oneCharErr; fb.className = "msg err"; inp.focus(); return; }
    TRIES++; const left = 3 - TRIES;
    if (left > 0) { fb.textContent = `${t.tryAgain} (${left} ${t.attemptsLeft})`; fb.className = "msg err"; inp.select(); }
    else { fb.textContent = t.outOfTries; fb.className = "msg err"; document.getElementById('back').classList.remove('hidden'); addFailed(LIST[IDX]); finishCard(); }
  }
}

function finishCard() {
  JUST_CHECKED = true; setTimeout(() => { JUST_CHECKED = false; }, 100);
  IS_SOLVED = true; updateExampleDisplay();
  document.getElementById('ans-input').disabled = true; document.getElementById('btn-check').disabled = true;
  document.getElementById('voice-box').classList.add('hidden');
  document.getElementById('btn-next').classList.remove('hidden'); document.getElementById('audio-bar').classList.remove('hidden');
  if (CUR_EX_FULL) document.getElementById('ex-box').classList.remove('hidden');
  const mode = document.getElementById('mode').value;
  const t = getUI();
  document.getElementById('btn-next').textContent = (mode === 'learn' && LEARN_STEP === 2) ? t.learnToSpeak : t.next;
}

function reveal() {
  if (document.getElementById('mode').value === 'recall') {
    const chips = document.getElementById('recall-chips');
    const missing = POOL.filter(w => !RECALL_FOUND.includes(w)).sort(() => Math.random() - 0.5).slice(0, 5);
    missing.forEach(m => {
      const chip = document.createElement('span');
      chip.className = 'r-chip missed';
      chip.textContent = `💡 ${m.foreign} (${m.hu})`;
      chips.appendChild(chip);
    });
    document.getElementById('btn-show').classList.add('hidden');
    finishCard();
    return;
  }

  IS_SOLVED = true; updateExampleDisplay();
  document.getElementById('back').classList.remove('hidden'); document.getElementById('btn-show').classList.add('hidden');
  document.getElementById('btn-next').classList.remove('hidden'); document.getElementById('audio-bar').classList.remove('hidden');
  if (CUR_EX_FULL) document.getElementById('ex-box').classList.remove('hidden');
}

function next() {
  const mode = document.getElementById('mode').value;
  if (mode === 'recall') {
    render();
    return;
  }

  if (mode === 'learn') {
    if (LEARN_STEP < 3) {
      LEARN_STEP++;
      render();
      return;
    }
    LEARN_STEP = 1;
    IDX++;
    if (IDX >= LIST.length) {
      if (confirm(getUI().learnFinishedAskQuiz)) {
        document.getElementById('mode').value = 'quiz';
        switchMode();
      } else {
        filterWords();
      }
    } else {
      render();
    }
    return;
  }

  const t = getUI(); IDX++;
  if (IDX >= LIST.length) {
    if (FAILED.length > 0) { alert(`${t.roundEndRetry} (${FAILED.length})`); LIST = [...FAILED].sort(() => Math.random() - 0.5); FAILED = []; IS_RETRY = true; IDX = 0; render(); }
    else { alert(t.roundEndSuccess); filterWords(); }
  } else render();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    if (JUST_CHECKED) { JUST_CHECKED = false; return; }
    if (document.activeElement && document.activeElement.id === 'ans-input') return;
    const nextBtn = document.getElementById('btn-next'), showBtn = document.getElementById('btn-show');
    if (nextBtn && !nextBtn.classList.contains('hidden')) { e.preventDefault(); next(); }
    else if (showBtn && !showBtn.classList.contains('hidden')) { e.preventDefault(); reveal(); }
  }
});

const APP_VERSION = "v2.1";
const EXEC_ID = "AKfycbzqLHxgcukR5AIFh72-WQWePaxXxdVOurhKYdVpEaXmjK4ukvVqSXcgkCJRUb-ujSpv"
const API_URL = "https://script.google.com/macros/s/AKfycbzqLHxgcukR5AIFh72-WQWePaxXxdVOurhKYdVpEaXmjK4ukvVqSXcgkCJRUb-ujSpv/exec";

let ALL = [], POOL = [], LIST = [], FAILED = [], IDX = 0, VALID = [], TRIES = 0;
let CUR_EN = "", CUR_EX_EN = "", CUR_EX_FULL = "", EN_FIRST = true, IS_SOLVED = false, IS_RETRY = false, JUST_CHECKED = false;

window.onload = async () => {
  const verEl = document.getElementById('app-version');
  if (verEl) verEl.textContent = "Verzió: " + APP_VERSION;
  await loadData();
};

async function loadData() {
  try {
    const res = await fetch(API_URL + "?t=" + Date.now());
    ALL = await res.json();
    updateTopicDropdowns();
    filterWords();
    renderManageList();
  } catch (e) {
    document.getElementById('front').textContent = "Hiba a táblázat elérésekor!";
  }
}

function normalize(str) {
  return String(str).toLowerCase().replace(/\([^)]*\)/g, '').replace(/[.,!?;:'"„”\-…–—]/g, '').replace(/\s+/g, ' ').trim();
}

function updateTopicDropdowns() {
  const sel = document.getElementById('topic'), dl = document.getElementById('tema-list'), curVal = sel.value;
  sel.innerHTML = `<option value="dolgozat">🔥 Következő szódolgozat</option><option value="all">📚 Összes szó</option>`;
  dl.innerHTML = "";
  [...new Set(ALL.map(x => x.tema))].forEach(t => {
    const o = document.createElement('option'); o.value = t; o.textContent = "📁 " + t; sel.appendChild(o);
    const dOpt = document.createElement('option'); dOpt.value = t; dl.appendChild(dOpt);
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
  const en = document.getElementById('new-en').value.trim(), hu = document.getElementById('new-hu').value.trim();
  const tema = document.getElementById('new-tema').value.trim() || "Általános";
  const peldaEn = document.getElementById('new-ex-en').value.trim(), peldaHu = document.getElementById('new-ex-hu').value.trim();
  const dolgozat = document.getElementById('new-dolg').checked;
  const msg = document.getElementById('add-msg'), btn = document.getElementById('btn-add');
  if (!en || !hu) { msg.textContent = "⚠️ Az angol és magyar szó kötelező!"; msg.className = "msg err"; return; }
  btn.disabled = true; btn.textContent = "Mentés folyamatban...";
  try {
    await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "add", en, hu, tema, dolgozat, peldaEn, peldaHu }) });
    document.getElementById('new-en').value = ""; document.getElementById('new-hu').value = "";
    document.getElementById('new-ex-en').value = ""; document.getElementById('new-ex-hu').value = "";
    msg.textContent = "✅ Elmentve a Google Táblázatba!"; msg.className = "msg ok";
    await loadData();
  } catch (e) { msg.textContent = "❌ Hiba a mentéskor!"; msg.className = "msg err"; }
  btn.disabled = false; btn.textContent = "Mentés a táblázatba";
}

function renderManageList() {
  const q = document.getElementById('search-word').value.trim().toLowerCase();
  const filterSelect = document.getElementById('manage-filter');
  const filterMode = filterSelect ? filterSelect.value : 'newest';
  const container = document.getElementById('manage-list'); container.innerHTML = "";
  const dolgCount = ALL.filter(w => w.dolgozat).length;
  const optDolg = document.getElementById('opt-dolg-count');
  if (optDolg) optDolg.textContent = `🔥 Kijelölve szódolgozatra (X) – ${dolgCount} db`;
  let filtered = ALL.filter(w => w.en.toLowerCase().includes(q) || w.hu.toLowerCase().includes(q) || w.tema.toLowerCase().includes(q));
  if (filterMode === 'dolgozat') { filtered = filtered.filter(w => w.dolgozat); filtered.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0) || b.row - a.row); }
  else if (filterMode === 'newest') filtered.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0) || b.row - a.row);
  else filtered.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0) || a.row - b.row);
  const limit = (q || filterMode === 'dolgozat') ? filtered.length : 80;
  filtered.slice(0, limit).forEach(w => {
    const div = document.createElement('div'); div.className = 'm-item';
    const dateStr = w.timestamp ? new Date(w.timestamp).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' }) + " • " : "";
    div.innerHTML = `<div class="m-info"><strong>${w.en}</strong> – ${w.hu}<br><span class="m-tag">${dateStr}${w.tema}</span></div>`;
    const btn = document.createElement('button'); btn.className = `toggle-btn ${w.dolgozat ? 'toggle-on' : 'toggle-off'}`;
    btn.textContent = w.dolgozat ? "🔥 Dolgozat (X)" : "Nincs jelölve"; btn.onclick = () => toggleDolgozat(w, btn);
    div.appendChild(btn); container.appendChild(div);
  });
}

async function toggleDolgozat(w, btn) {
  const newState = !w.dolgozat; btn.disabled = true; btn.textContent = "Mentés...";
  try {
    await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "toggle", row: w.row, en: w.en, dolgozat: newState }) });
    w.dolgozat = newState; renderManageList();
  } catch (e) { btn.textContent = "Hiba!"; }
  btn.disabled = false;
}
function speak(txt, rate) {
  if (!txt || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt); u.lang = 'en-US'; u.rate = rate; window.speechSynthesis.speak(u);
}
function sayWord(r) { if (CUR_EN) speak(CUR_EN, r === 0.6 ? 0.45 : r); }
function sayEx(rate = 0.85) { if (CUR_EX_EN) speak(CUR_EX_EN.split('\n').map(l => l.trim()).filter(Boolean).join('. '), rate); }

function filterWords() {
  const v = document.getElementById('topic').value;
  POOL = v === 'all' ? [...ALL] : (v === 'dolgozat' ? ALL.filter(w => w.dolgozat) : ALL.filter(w => w.tema === v));
  LIST = [...POOL].sort(() => Math.random() - 0.5);
  FAILED = []; IS_RETRY = false; IDX = 0; render();
}

function getMatches(w, enFirst) {
  const sKey = enFirst ? 'en' : 'hu', prompt = w[sKey].trim().toLowerCase();
  return ALL.filter(x => x[sKey].trim().toLowerCase() === prompt);
}

function formatExamples(rows) {
  const enList = [], fullList = [];
  rows.forEach(r => {
    if (r.peldaEn) { enList.push(r.peldaEn); fullList.push(r.peldaHu ? `${r.peldaEn}\n(${r.peldaHu})` : r.peldaEn); }
    else if (r.peldaHu) fullList.push(r.peldaHu);
  });
  CUR_EX_EN = [...new Set(enList)].join("\n\n"); CUR_EX_FULL = [...new Set(fullList)].join("\n\n");
}

function updateExampleDisplay() { document.getElementById('ex-text').textContent = (IS_SOLVED ? CUR_EX_FULL : CUR_EX_EN) || "Nincs példamondat."; }
function addFailed(w) { if (!FAILED.some(f => f.en === w.en && f.hu === w.hu)) FAILED.push(w); }

function buildQuiz(w, isVoiceMode = false) {
  const qBox = document.getElementById('quiz-box'); qBox.innerHTML = "";
  const tKey = EN_FIRST ? 'hu' : 'en', correctChoice = w[tKey].split(/[,/]/)[0].trim();
  const validLower = VALID.map(v => normalize(v));
  let sameCat = POOL.filter(item => item.tema === w.tema);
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
  const fb = document.getElementById('feedback'), isRight = VALID.some(v => normalize(v) === normalize(chosen));
  const allBtns = document.querySelectorAll('.q-opt'); allBtns.forEach(b => b.disabled = true);
  if (isRight) {
    btn.classList.add('correct'); applySpecificRow(chosen);
    fb.textContent = VALID.length > 1 ? `🎉 Ügyes vagy! (${VALID.join(" / ")})` : "🎉 Ügyes vagy, helyes!"; fb.className = "msg ok";
  } else {
    btn.classList.add('wrong');
    allBtns.forEach(b => { if (VALID.some(v => normalize(v) === normalize(b.textContent))) b.classList.add('correct'); });
    fb.textContent = "❌ Sajnos nem ez az! Ezt a végén még ismételjük."; fb.className = "msg err"; addFailed(LIST[IDX]);
  }
  finishCard();
}

function applySpecificRow(chosen) {
  const cleanChosen = normalize(chosen), matches = getMatches(LIST[IDX], EN_FIRST), tKey = EN_FIRST ? 'hu' : 'en';
  const row = matches.find(r => r[tKey].split(/[,/]/).some(s => normalize(s) === cleanChosen));
  if (row) { CUR_EN = row.en; formatExamples([row]); }
}

function render() {
  const f = document.getElementById('front'), b = document.getElementById('back'), exBox = document.getElementById('ex-box');
  const typeBox = document.getElementById('type-box'), quizBox = document.getElementById('quiz-box'), voiceBox = document.getElementById('voice-box');
  const inp = document.getElementById('ans-input'), fb = document.getElementById('feedback'), mode = document.getElementById('mode').value, audioBar = document.getElementById('audio-bar');
  b.classList.add('hidden'); typeBox.classList.add('hidden'); quizBox.classList.add('hidden'); voiceBox.classList.add('hidden');
  document.getElementById('btn-show').classList.add('hidden'); document.getElementById('btn-next').classList.add('hidden');
  document.getElementById('heard-text').textContent = "";
  fb.textContent = ""; fb.className = "msg"; inp.value = ""; inp.disabled = false; document.getElementById('btn-check').disabled = false;
  TRIES = 0; IS_SOLVED = false;
  if (!LIST.length) { f.textContent = "Nincs szó!"; audioBar.classList.add('hidden'); exBox.classList.add('hidden'); document.getElementById('badge').textContent = "-"; document.getElementById('count').textContent = "0 / 0"; return; }
  const w = LIST[IDX], d = document.getElementById('dir').value;
  EN_FIRST = d === 'en-hu' || (d === 'random' && Math.random() < 0.5);
  f.textContent = EN_FIRST ? w.en : w.hu;
  const matches = getMatches(w, EN_FIRST), tKey = EN_FIRST ? 'hu' : 'en';
  let ans = []; matches.forEach(r => ans.push(...r[tKey].split(/[,/]/).map(s => s.trim()).filter(Boolean)));
  VALID = [...new Set(ans)]; b.textContent = VALID.join(" / ");
  CUR_EN = [...new Set(matches.map(m => m.en))].join(", "); formatExamples(matches); updateExampleDisplay();
  if (EN_FIRST) { audioBar.classList.remove('hidden'); if (CUR_EX_EN) exBox.classList.remove('hidden'); else exBox.classList.add('hidden'); }
  else { audioBar.classList.add('hidden'); exBox.classList.add('hidden'); }
  document.getElementById('badge').textContent = (IS_RETRY ? "🔁 Ismétlés • " : "") + w.tema;
  document.getElementById('count').textContent = `${IDX + 1} / ${LIST.length} szó` + (FAILED.length ? ` (Ismétlésre vár: ${FAILED.length})` : "");
  if (mode === 'type') { typeBox.classList.remove('hidden'); setTimeout(() => inp.focus(), 100); }
  else if (mode === 'quiz') { quizBox.classList.remove('hidden'); buildQuiz(w, false); }
  else if (mode === 'quiz-voice') { quizBox.classList.remove('hidden'); voiceBox.classList.remove('hidden'); buildQuiz(w, true); }
  else if (mode === 'voice') { voiceBox.classList.remove('hidden'); }
  else document.getElementById('btn-show').classList.remove('hidden');
}

function checkAns() {
  const inp = document.getElementById('ans-input'), fb = document.getElementById('feedback');
  const rawUser = inp.value.trim(), cleanUser = normalize(rawUser);
  if (!cleanUser) return;
  const matched = VALID.find(a => normalize(a) === cleanUser || a.toLowerCase() === rawUser.toLowerCase());
  if (matched) {
    applySpecificRow(matched);
    const fullAnswerText = VALID.join(" / ");
    fb.textContent = (VALID.length > 1 || matched.toLowerCase() !== rawUser.toLowerCase()) ? `🎉 Ügyes vagy! (${fullAnswerText})` : "🎉 Ügyes vagy, helyes!";
    fb.className = "msg ok"; finishCard();
  } else {
    if (cleanUser.length === 1 && !VALID.some(a => normalize(a).length === 1)) { fb.textContent = "⚠️ Csak 1 betűt írtál be! Írd be a teljes szót."; fb.className = "msg err"; inp.focus(); return; }
    TRIES++; const left = 3 - TRIES;
    if (left > 0) { fb.textContent = `❌ Nem jó, próbáld újra! (${left} lehetőség maradt)`; fb.className = "msg err"; inp.select(); }
    else { fb.textContent = "❌ Elfogyott a 3 próbálkozás! Ezt a végén ismételjük."; fb.className = "msg err"; document.getElementById('back').classList.remove('hidden'); addFailed(LIST[IDX]); finishCard(); }
  }
}

function finishCard() {
  JUST_CHECKED = true; setTimeout(() => { JUST_CHECKED = false; }, 100);
  IS_SOLVED = true; updateExampleDisplay();
  document.getElementById('ans-input').disabled = true; document.getElementById('btn-check').disabled = true;
  document.getElementById('voice-box').classList.add('hidden');
  document.getElementById('btn-next').classList.remove('hidden'); document.getElementById('audio-bar').classList.remove('hidden');
  if (CUR_EX_FULL) document.getElementById('ex-box').classList.remove('hidden');
}

function reveal() {
  IS_SOLVED = true; updateExampleDisplay();
  document.getElementById('back').classList.remove('hidden'); document.getElementById('btn-show').classList.add('hidden');
  document.getElementById('btn-next').classList.remove('hidden'); document.getElementById('audio-bar').classList.remove('hidden');
  if (CUR_EX_FULL) document.getElementById('ex-box').classList.remove('hidden');
}

function next() {
  IDX++;
  if (IDX >= LIST.length) {
    if (FAILED.length > 0) { alert(`🔁 A kör végére értél! Most átismételjük a hibázott szavakat (${FAILED.length} db).`); LIST = [...FAILED].sort(() => Math.random() - 0.5); FAILED = []; IS_RETRY = true; IDX = 0; render(); }
    else { alert("🏆 Gratulálok! Minden szót hibátlanul megtanultál! Újrakezdjük a paklit."); filterWords(); }
  } else render();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    if (JUST_CHECKED) { JUST_CHECKED = false; return; }
    const nextBtn = document.getElementById('btn-next'), showBtn = document.getElementById('btn-show');
    if (nextBtn && !nextBtn.classList.contains('hidden')) { e.preventDefault(); next(); }
    else if (showBtn && !showBtn.classList.contains('hidden')) { e.preventDefault(); reveal(); }
  }
});

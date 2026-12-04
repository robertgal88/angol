const SHEET_PATH = "2PACX-1vT5-K3bZu-y8745V4Wj_fGTPrWODgBTomaE9yxWTly8uAho3eedq5zmLM8bH8At3hw7e-N-8GLhSAf_";
const GOOGLE_SHEET_CSV_URL = "https://" + "docs" + "." + "google" + "." + "com/spreadsheets/d/e/" + SHEET_PATH + "/pub?gid=0&single=true&output=csv";


let ALL = [], POOL = [], LIST = [], FAILED = [], IDX = 0, VALID = [], TRIES = 0;
let CUR_EN = "", CUR_EX_EN = "", CUR_EX_FULL = "", EN_FIRST = true, IS_SOLVED = false, IS_RETRY = false;

window.onload = async () => {
  try {
    const res = await fetch(GOOGLE_SHEET_CSV_URL + "&t=" + Date.now());
    const text = await res.text();
    ALL = parseCSV(text);
    const sel = document.getElementById('topic');
    [...new Set(ALL.map(x => x.tema))].forEach(t => {
      const o = document.createElement('option');
      o.value = t; o.textContent = "📁 " + t; sel.appendChild(o);
    });
    filterWords();
  } catch (e) {
    document.getElementById('front').textContent = "Hiba a táblázat betöltésekor!";
  }
};

function parseCSV(text) {
  const lines = text.split(/\r?\n/);
  const result = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cols = [];
    let cur = '', inQ = false;
    for (let ch of lines[i]) {
      if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    cols.push(cur.trim());
    if (cols[0] && cols[1]) {
      result.push({
        en: cols[0],
        hu: cols[1],
        tema: cols[2] || "Általános",
        dolgozat: (cols[3] || "").toLowerCase() === "x",
        peldaEn: cols[4] || "",
        peldaHu: cols[5] || ""
      });
    }
  }
  return result;
}

function speak(txt, rate) {
  if (!txt || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = 'en-US'; u.rate = rate;
  window.speechSynthesis.speak(u);
}
function sayWord(r) { if (CUR_EN) speak(CUR_EN, r); }
function sayEx() {
  if (!CUR_EX_EN) return;
  const clean = CUR_EX_EN.split('\n').map(l => l.trim()).filter(Boolean).join('. ');
  speak(clean, 0.9);
}

function filterWords() {
  const v = document.getElementById('topic').value;
  POOL = v === 'all' ? [...ALL] : (v === 'dolgozat' ? ALL.filter(w => w.dolgozat) : ALL.filter(w => w.tema === v));
  LIST = [...POOL].sort(() => Math.random() - 0.5);
  FAILED = []; IS_RETRY = false; IDX = 0;
  render();
}

function getMatches(w, enFirst) {
  const sKey = enFirst ? 'en' : 'hu';
  const prompt = w[sKey].trim().toLowerCase();
  return ALL.filter(x => x[sKey].trim().toLowerCase() === prompt);
}

function formatExamples(rows) {
  const enList = [], fullList = [];
  rows.forEach(r => {
    if (r.peldaEn) {
      enList.push(r.peldaEn);
      fullList.push(r.peldaHu ? `${r.peldaEn}\n(${r.peldaHu})` : r.peldaEn);
    } else if (r.peldaHu) {
      fullList.push(r.peldaHu);
    }
  });
  CUR_EX_EN = [...new Set(enList)].join("\n\n");
  CUR_EX_FULL = [...new Set(fullList)].join("\n\n");
}

function updateExampleDisplay() {
  const txt = IS_SOLVED ? CUR_EX_FULL : CUR_EX_EN;
  document.getElementById('ex-text').textContent = txt || "Nincs példamondat.";
}

function addFailed(wordObj) {
  if (!FAILED.some(f => f.en === wordObj.en && f.hu === wordObj.hu)) FAILED.push(wordObj);
}
function buildQuiz(w) {
  const qBox = document.getElementById('quiz-box');
  qBox.innerHTML = "";
  const tKey = EN_FIRST ? 'hu' : 'en';
  const correctChoice = w[tKey].split(/[,/]/)[0].trim();
  const validLower = VALID.map(v => v.toLowerCase());

  let sameCat = POOL.filter(item => item.tema === w.tema);
  if (sameCat.length < 4) sameCat = [...POOL];

  let distractors = [];
  sameCat.forEach(item => {
    const candidate = item[tKey].split(/[,/]/)[0].trim();
    if (candidate && !validLower.includes(candidate.toLowerCase()) && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
  });

  distractors.sort(() => Math.random() - 0.5);
  const options = [correctChoice, ...distractors.slice(0, 3)].sort(() => Math.random() - 0.5);

  options.forEach(optText => {
    const btn = document.createElement('button');
    btn.className = 'q-opt';
    btn.textContent = optText;
    btn.onclick = () => checkQuiz(btn, optText);
    qBox.appendChild(btn);
  });
}

function checkQuiz(clickedBtn, chosenText) {
  const fb = document.getElementById('feedback');
  const isRight = VALID.some(v => v.toLowerCase() === chosenText.toLowerCase());
  const allBtns = document.querySelectorAll('.q-opt');
  allBtns.forEach(b => b.disabled = true);

  if (isRight) {
    clickedBtn.classList.add('correct');
    applySpecificRow(chosenText);
    fb.textContent = VALID.length > 1 ? `🎉 Ügyes vagy! (${VALID.join(" / ")})` : "🎉 Ügyes vagy, helyes!";
    fb.className = "msg ok";
  } else {
    clickedBtn.classList.add('wrong');
    allBtns.forEach(b => {
      if (VALID.some(v => v.toLowerCase() === b.textContent.toLowerCase())) b.classList.add('correct');
    });
    fb.textContent = "❌ Sajnos nem ez az! Ezt a végén még ismételjük.";
    fb.className = "msg err";
    addFailed(LIST[IDX]);
  }
  finishCard();
}

function applySpecificRow(chosenText) {
  const uVal = chosenText.trim().toLowerCase();
  const matches = getMatches(LIST[IDX], EN_FIRST);
  const tKey = EN_FIRST ? 'hu' : 'en';
  const specificRow = matches.find(r => r[tKey].split(/[,/]/).map(s => s.trim().toLowerCase()).includes(uVal));
  if (specificRow) {
    CUR_EN = specificRow.en;
    formatExamples([specificRow]);
  }
}

function render() {
  const f = document.getElementById('front'), b = document.getElementById('back');
  const exBox = document.getElementById('ex-box'), typeBox = document.getElementById('type-box');
  const quizBox = document.getElementById('quiz-box'), inp = document.getElementById('ans-input');
  const fb = document.getElementById('feedback'), mode = document.getElementById('mode').value;
  const audioBar = document.getElementById('audio-bar');

  b.classList.add('hidden'); typeBox.classList.add('hidden'); quizBox.classList.add('hidden');
  document.getElementById('btn-show').classList.add('hidden');
  document.getElementById('btn-next').classList.add('hidden');
  fb.textContent = ""; fb.className = "msg";
  inp.value = ""; inp.disabled = false;
  document.getElementById('btn-check').disabled = false;
  TRIES = 0; IS_SOLVED = false;

  if (!LIST.length) {
    f.textContent = "Nincs szó!"; audioBar.classList.add('hidden'); exBox.classList.add('hidden');
    document.getElementById('badge').textContent = "-";
    document.getElementById('count').textContent = "0 / 0"; return;
  }

  const w = LIST[IDX], d = document.getElementById('dir').value;
  EN_FIRST = d === 'en-hu' || (d === 'random' && Math.random() < 0.5);
  f.textContent = EN_FIRST ? w.en : w.hu;

  const matches = getMatches(w, EN_FIRST);
  const tKey = EN_FIRST ? 'hu' : 'en';
  let ans = [];
  matches.forEach(r => ans.push(...r[tKey].split(/[,/]/).map(s => s.trim()).filter(Boolean)));
  VALID = [...new Set(ans)];
  b.textContent = VALID.join(" / ");

  CUR_EN = [...new Set(matches.map(m => m.en))].join(", ");
  formatExamples(matches);
  updateExampleDisplay();

  if (EN_FIRST) {
    audioBar.classList.remove('hidden');
    if (CUR_EX_EN) exBox.classList.remove('hidden');
    else exBox.classList.add('hidden');
  } else {
    audioBar.classList.add('hidden');
    exBox.classList.add('hidden');
  }

  document.getElementById('badge').textContent = (IS_RETRY ? "🔁 Ismétlés • " : "") + w.tema;
  document.getElementById('count').textContent = `${IDX + 1} / ${LIST.length} szó` + (FAILED.length ? ` (Ismétlésre vár: ${FAILED.length})` : "");

  if (mode === 'type') {
    typeBox.classList.remove('hidden');
    setTimeout(() => inp.focus(), 100);
  } else if (mode === 'quiz') {
    quizBox.classList.remove('hidden');
    buildQuiz(w);
  } else {
    document.getElementById('btn-show').classList.remove('hidden');
  }
}

function checkAns() {
  const inp = document.getElementById('ans-input'), fb = document.getElementById('feedback');
  const uVal = inp.value.trim().toLowerCase();
  if (!uVal) return;

  const matchedText = VALID.find(a => a.toLowerCase() === uVal);

  if (matchedText) {
    applySpecificRow(matchedText);
    fb.textContent = VALID.length > 1 ? `🎉 Ügyes vagy! (${VALID.join(" / ")})` : "🎉 Ügyes vagy, helyes!";
    fb.className = "msg ok";
    finishCard();
  } else {
    if (uVal.length === 1 && !VALID.some(a => a.length === 1)) {
      fb.textContent = "⚠️ Csak 1 betűt írtál be! Írd be a teljes szót.";
      fb.className = "msg err";
      inp.focus();
      return;
    }

    TRIES++;
    const left = 3 - TRIES;
    if (left > 0) {
      fb.textContent = `❌ Nem jó, próbáld újra! (${left} lehetőség maradt)`;
      fb.className = "msg err";
      inp.select();
    } else {
      fb.textContent = "❌ Elfogyott a 3 próbálkozás! Ezt a végén ismételjük.";
      fb.className = "msg err";
      document.getElementById('back').classList.remove('hidden');
      addFailed(LIST[IDX]);
      finishCard();
    }
  }
}

function finishCard() {
  IS_SOLVED = true;
  updateExampleDisplay();
  document.getElementById('ans-input').disabled = true;
  document.getElementById('btn-check').disabled = true;
  document.getElementById('btn-next').classList.remove('hidden');
  document.getElementById('audio-bar').classList.remove('hidden');
  if (CUR_EX_FULL) document.getElementById('ex-box').classList.remove('hidden');
}

function reveal() {
  IS_SOLVED = true;
  updateExampleDisplay();
  document.getElementById('back').classList.remove('hidden');
  document.getElementById('btn-show').classList.add('hidden');
  document.getElementById('btn-next').classList.remove('hidden');
  document.getElementById('audio-bar').classList.remove('hidden');
  if (CUR_EX_FULL) document.getElementById('ex-box').classList.remove('hidden');
}

function next() {
  IDX++;
  if (IDX >= LIST.length) {
    if (FAILED.length > 0) {
      alert(`🔁 A kör végére értél! Most átismételjük a hibázott szavakat (${FAILED.length} db).`);
      LIST = [...FAILED].sort(() => Math.random() - 0.5);
      FAILED = [];
      IS_RETRY = true;
      IDX = 0;
      render();
    } else {
      alert("🏆 Gratulálok! Minden szót hibátlanul megtanultál! Újrakezdjük a paklit.");
      filterWords();
    }
  } else {
    render();
  }
}


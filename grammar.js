const IRREGULAR_PLURALS = {
  "child": "children", "man": "men", "woman": "women", "person": "people",
  "foot": "feet", "tooth": "teeth", "goose": "geese", "mouse": "mice",
  "sheep": "sheep", "deer": "deer", "fish": "fish", "ox": "oxen",
  "leaf": "leaves", "wolf": "wolves", "knife": "knives", "life": "lives", "wife": "wives"
};

// Kiejtés szerinti kivételek az a/an névelőhöz
const AN_EXCEPTIONS = ["hour", "honest", "honor", "honour", "heir"];
const A_EXCEPTIONS = ["university", "uniform", "unicorn", "user", "use", "useful", "european", "one"];

function isNounItem(w) {
  if (w.type === 'uncountable' || w.type === 'verb' || w.type === 'adj') return false;
  if (w.type === 'noun') return true;
  // Ha nincs kitöltve a Type oszlop, a jellemző főnévi témákból következtet
  const nounTopics = ['állat', 'animal', 'gyümölcs', 'fruit', 'zöldség', 'vegetable', 'étel', 'food', 'testrész', 'body', 'ruha', 'clothes', 'család', 'family', 'tárgy', 'object', 'ház', 'house', 'iskola', 'school', 'jármű', 'transport', 'sport', 'szakma', 'job'];
  const top = w.topic.toLowerCase();
  const word = w.foreign.toLowerCase();
  // Több szavas kifejezéseket és mondatokat kizárunk
  if (word.includes(' ') || word.includes('?') || word.includes('!')) return false;
  return nounTopics.some(nt => top.includes(nt));
}

function getPluralForm(singular) {
  const w = singular.trim().toLowerCase();
  if (IRREGULAR_PLURALS[w]) return IRREGULAR_PLURALS[w];
  if (w.endsWith('y') && !/[aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  if (/(s|ss|sh|ch|x|z|o)$/.test(w) && !['photo', 'piano', 'radio'].includes(w)) return w + 'es';
  return w + 's';
}

function getCorrectArticle(word) {
  const raw = word.trim();
  const w = raw.toLowerCase();

  // 1. Kiejtés szerinti kivételek
  if (AN_EXCEPTIONS.some(ex => w.startsWith(ex))) return 'an';
  if (A_EXCEPTIONS.some(ex => w.startsWith(ex))) return 'a';

  // 2. Csupa nagybetűs mozaikszavak (pl. SAP, LED, USB, HTML)
  if (/^[A-Z]{2,}/.test(raw)) {
    const firstChar = raw[0];
    // Az F, H, L, M, N, R, S, X betűk kiejtése magánhangzóval kezdődik (pl. "es-ei-pi")
    if ("AEFHILMNORSX".includes(firstChar) && !raw.startsWith("U")) return 'an';
    return 'a';
  }

  // 3. Általános magánhangzós szabály
  return /^[aeiou]/.test(w) ? 'an' : 'a';
}


function buildArticleQuiz(w) {
  const qBox = document.getElementById('quiz-box');
  qBox.innerHTML = "";
  qBox.classList.remove('hidden');

  const correctArt = getCorrectArticle(w.foreign);
  VALID = [correctArt, `${correctArt} ${w.foreign}`];

  ['a', 'an'].forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'q-opt';
    btn.textContent = `${opt} ${w.foreign}`;
    btn.onclick = () => checkArticleQuiz(btn, opt, correctArt, w.foreign);
    qBox.appendChild(btn);
  });
}

function checkArticleQuiz(btn, chosenArt, correctArt, word) {
  const fb = document.getElementById('feedback');
  const allBtns = document.querySelectorAll('.q-opt');
  allBtns.forEach(b => b.disabled = true);

  if (chosenArt === correctArt) {
    btn.classList.add('correct');
    fb.textContent = `🎉 Correct! (${correctArt} ${word})`;
    fb.className = "msg ok";
  } else {
    btn.classList.add('wrong');
    allBtns.forEach(b => { if (b.textContent.startsWith(correctArt + ' ')) b.classList.add('correct'); });
    fb.textContent = `❌ Not quite! Correct: "${correctArt} ${word}". We'll review this.`;
    fb.className = "msg err";
    addFailed(LIST[IDX]);
  }
  CUR_FOR = `${correctArt} ${word}`;
  finishCard();
}

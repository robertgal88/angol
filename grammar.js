const IRREGULAR_PLURALS = {
  "child": "children", "man": "men", "woman": "women", "person": "people",
  "foot": "feet", "tooth": "teeth", "goose": "geese", "mouse": "mice",
  "sheep": "sheep", "deer": "deer", "fish": "fish", "ox": "oxen",
  "leaf": "leaves", "wolf": "wolves", "knife": "knives", "life": "lives", "wife": "wives",
  "scarf": "scarves", "shelf": "shelves", "half": "halves", "loaf": "loaves", "thief": "thieves",
  "potato": "potatoes", "tomato": "tomatoes", "hero": "heroes", "cactus": "cacti", "die": "dice"
};

const UNCOUNTABLE_WORDS = [
  "water", "milk", "juice", "tea", "coffee", "cocoa", "lemonade", "cola",
  "bread", "butter", "cheese", "meat", "ham", "chicken", "beef", "pork",
  "rice", "pasta", "spaghetti", "sugar", "salt", "pepper", "flour", "soup",
  "honey", "jam", "chocolate", "ice cream", "yogurt", "yoghurt", "cereal", "food",
  "paper", "wood", "glass", "gold", "silver", "plastic", "cotton", "wool",
  "rain", "snow", "wind", "ice", "weather", "air", "sunshine", "grass", "sand",
  "music", "homework", "housework", "money", "time", "fun", "help", "love", "information", "news", "art", "sport",
  "football", "soccer", "basketball", "tennis", "golf", "volleyball", "handball", "baseball", "hockey", "badminton", "chess"
];

const ALWAYS_PLURAL = [
  "jeans", "trousers", "pants", "shorts", "pajamas", "pyjamas", "tights",
  "glasses", "sunglasses", "scissors", "clothes", "headphones", "stairs"
];

const AN_EXCEPTIONS = ["hour", "honest", "honor", "honour", "heir"];
const A_EXCEPTIONS = ["university", "uniform", "unicorn", "user", "use", "useful", "european", "euro", "ukulele", "one"];

function isNounItem(w) {
  if (w.type === 'uncountable' || w.type === 'verb' || w.type === 'adj') return false;
  
  const word = w.foreign.trim().toLowerCase();
  if (word.includes('?') || word.includes('!')) return false;

  if (UNCOUNTABLE_WORDS.includes(word) || ALWAYS_PLURAL.includes(word)) return false;

  // Az "-ics" végződésű sportok és tantárgyak (pl. athletics, gymnastics, physics) megszámlálhatatlanok
  if (word.endsWith('ics') || word === 'maths') return false;

  const countableIng = ['ring', 'king', 'wing', 'thing', 'spring', 'string', 'swing', 'pudding', 'earring'];
  if (word.endsWith('ing') && !countableIng.includes(word)) return false;

  if (w.type === 'noun') return true;

  if (word.includes(' ')) return false;
  const nounTopics = ['állat', 'animal', 'gyümölcs', 'fruit', 'zöldség', 'vegetable', 'étel', 'food', 'testrész', 'body', 'ruha', 'clothes', 'család', 'family', 'tárgy', 'object', 'ház', 'house', 'iskola', 'school', 'jármű', 'transport', 'sport', 'szakma', 'job'];
  const top = w.topic.toLowerCase();
  return nounTopics.some(nt => top.includes(nt));
}

function getPluralForm(singular) {
  const w = singular.trim().toLowerCase();
  if (IRREGULAR_PLURALS[w]) return IRREGULAR_PLURALS[w];
  if (w.endsWith('y') && !/[aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  if (/(s|ss|sh|ch|x|z|o)$/.test(w) && !['photo', 'piano', 'radio', 'kilo', 'video', 'zoo'].includes(w)) return w + 'es';
  return w + 's';
}

function getCorrectArticle(word) {
  const raw = word.trim();
  const w = raw.toLowerCase();

  if (AN_EXCEPTIONS.some(ex => w.startsWith(ex))) return 'an';
  if (A_EXCEPTIONS.some(ex => w.startsWith(ex))) return 'a';

  if (/^[A-Z]{2,}/.test(raw)) {
    const firstChar = raw[0];
    if ("AEFHILMNORSX".includes(firstChar) && !raw.startsWith("U")) return 'an';
    return 'a';
  }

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

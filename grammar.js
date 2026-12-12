// Névelő / Nem választó opciók nyelvenként
function getArticleOptions() {
  const code = typeof getSheetMeta === 'function'
    ? getSheetMeta().targetLang
    : CURRENT_LANG.split(',')[0].trim().replace('Words_', '').split('_')[0].toUpperCase();
  if (code === 'FR') return ['le', 'la', "l'", 'un', 'une'];
  if (code === 'DE') return ['der', 'die', 'das'];
  return ['a', 'an'];
}

function buildArticleQuiz(w) {
  const qBox = document.getElementById('quiz-box');
  qBox.innerHTML = "";
  qBox.classList.remove('hidden');

  const correctArt = w.article.trim();
  const fullCorrect = correctArt.endsWith("'") ? `${correctArt}${w.foreign}` : `${correctArt} ${w.foreign}`;
  VALID = [correctArt, fullCorrect];

  // Ha franciánál sok opció van, csak a releváns párt (pl. le/la vagy un/une) vagy a fő opciókat mutatjuk
  let opts = getArticleOptions();
  if (opts.length > 3) {
    if (['un', 'une'].includes(correctArt.toLowerCase())) opts = ['un', 'une'];
    else opts = ['le', 'la', "l'"];
  }

  opts.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'q-opt';
    const label = opt.endsWith("'") ? `${opt}${w.foreign}` : `${opt} ${w.foreign}`;
    btn.textContent = label;
    btn.onclick = () => checkArticleQuiz(btn, opt, correctArt, fullCorrect);
    qBox.appendChild(btn);
  });
}

function checkArticleQuiz(btn, chosenArt, correctArt, fullCorrect) {
  const t = getUI();
  const fb = document.getElementById('feedback');
  const allBtns = document.querySelectorAll('.q-opt');
  allBtns.forEach(b => b.disabled = true);

  if (chosenArt.toLowerCase() === correctArt.toLowerCase()) {
    btn.classList.add('correct');
    fb.textContent = `${t.correctMulti} (${fullCorrect})`;
    fb.className = "msg ok";
  } else {
    btn.classList.add('wrong');
    allBtns.forEach(b => {
      if (normalize(b.textContent) === normalize(fullCorrect)) b.classList.add('correct');
    });
    fb.textContent = `${t.wrongQuiz} (${fullCorrect})`;
    fb.className = "msg err";
    addFailed(LIST[IDX]);
  }
  CUR_FOR = fullCorrect;
  finishCard();
}

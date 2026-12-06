const UI_TEXTS = {
  EN: {
    langCode: "en-US",
    title: "🇬🇧 English Practice",
    listen: "🔊 Listen",
    slow: "🐢 Slow",
    typePlaceholder: "Type your answer...",
    check: "Check",
    micStart: "🎤 Tap & Speak!",
    micListening: "🔴 Listening... Speak now!",
    heard: "Heard:",
    showAns: "Show Answer",
    next: "Next ➔",
    modeQuiz: "🎯 Multiple Choice (4 options)",
    modeQuizVoice: "🎯🎤 Quiz + Voice (Speak option)",
    modeType: "✍️ Typing Practice",
    modeVoice: "🎤 Voice Practice (Recall)",
    modeCard: "👀 Flashcards",
    modeManage: "⚙️ Manage Words (Admin)",
    topicTest: "🔥 Next Vocabulary Test",
    topicAll: "📚 All Words",
    dirRandom: "🔀 Random Direction (HU / EN)",
    dirHuToFor: "🇭🇺 Hungarian ➔ 🇬🇧 English",
    dirForToHu: "🇬🇧 English ➔ 🇭🇺 Hungarian",
    correctMsg: "🎉 Great job, correct!",
    correctMulti: "🎉 Great job!",
    oneCharErr: "⚠️ Only 1 character typed! Enter the full word.",
    tryAgain: "❌ Not quite, try again!",
    attemptsLeft: "attempts left",
    outOfTries: "❌ Out of 3 attempts! We will review this at the end.",
    wrongQuiz: "❌ Not this one! We will review this at the end.",
    retryBadge: "🔁 Retry",
    toReview: "To review",
    noWords: "No words found!",
    noExample: "No example sentence.",
    roundEndRetry: "🔁 End of round! Let's review the missed words:",
    roundEndSuccess: "🏆 Congratulations! You mastered all words! Restarting deck.",
    logout: "Logout"
  },
  FR: {
    langCode: "fr-FR",
    title: "🇫🇷 Pratique du Français",
    listen: "🔊 Écouter",
    slow: "🐢 Lentement",
    typePlaceholder: "Écris ta réponse...",
    check: "Vérifier",
    micStart: "🎤 Appuie et parle !",
    micListening: "🔴 J'écoute... Parle !",
    heard: "Entendu :",
    showAns: "Voir la réponse",
    next: "Suivant ➔",
    modeQuiz: "🎯 Choix multiple (4 options)",
    modeQuizVoice: "🎯🎤 Quiz + Voix (Dire l'option)",
    modeType: "✍️ Écriture",
    modeVoice: "🎤 Pratique orale",
    modeCard: "👀 Cartes mémoire",
    modeManage: "⚙️ Gérer les mots (Admin)",
    topicTest: "🔥 Prochain contrôle",
    topicAll: "📚 Tous les mots",
    dirRandom: "🔀 Direction aléatoire (HU / FR)",
    dirHuToFor: "🇭🇺 Hongrois ➔ 🇫🇷 Français",
    dirForToHu: "🇫🇷 Français ➔ 🇭🇺 Hongrois",
    correctMsg: "🎉 Bravo, c'est correct !",
    correctMulti: "🎉 Bravo !",
    oneCharErr: "⚠️ Un seul caractère ! Écris le mot entier.",
    tryAgain: "❌ Pas tout à fait, réessaie !",
    attemptsLeft: "essais restants",
    outOfTries: "❌ Plus d'essais ! On le reverra à la fin.",
    wrongQuiz: "❌ Ce n'est pas ça ! On le reverra à la fin.",
    retryBadge: "🔁 Révision",
    toReview: "À revoir",
    noWords: "Aucun mot trouvé !",
    noExample: "Pas de phrase d'exemple.",
    roundEndRetry: "🔁 Fin du tour ! Révisons les mots manqués :",
    roundEndSuccess: "🏆 Félicitations ! Tu maîtrises tous les mots !",
    logout: "Déconnexion"
  }
};

function getUI() {
  const code = CURRENT_LANG.replace('Words_', '').toUpperCase();
  return UI_TEXTS[code] || UI_TEXTS.EN;
}

function applyUITexts() {
  const t = getUI();
  document.getElementById('app-title').textContent = t.title;
  document.getElementById('btn-logout').textContent = t.logout;
  document.getElementById('btn-listen').textContent = t.listen;
  document.getElementById('btn-slow').textContent = t.slow;
  document.getElementById('ans-input').placeholder = t.typePlaceholder;
  document.getElementById('btn-check').textContent = t.check;
  document.getElementById('btn-mic').textContent = t.micStart;
  document.getElementById('btn-show').textContent = t.showAns;
  document.getElementById('btn-next').textContent = t.next;

  const modeSel = document.getElementById('mode');
  modeSel.options[0].textContent = t.modeQuiz;
  modeSel.options[1].textContent = t.modeQuizVoice;
  modeSel.options[2].textContent = t.modeType;
  modeSel.options[3].textContent = t.modeVoice;
  modeSel.options[4].textContent = t.modeCard;
  modeSel.options[5].textContent = t.modeManage;

  const dirSel = document.getElementById('dir');
  dirSel.options[0].textContent = t.dirRandom;
  dirSel.options[1].textContent = t.dirHuToFor;
  dirSel.options[2].textContent = t.dirForToHu;
}

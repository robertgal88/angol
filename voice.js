let ACTIVE_REC = null;

function startListening() {
  const t = getUI();
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const fb = document.getElementById('feedback');
  const heardEl = document.getElementById('heard-text');
  const micBtn = document.getElementById('btn-mic');
  const mode = document.getElementById('mode').value;

  if (!SpeechRec) {
    fb.textContent = "⚠️ Speech recognition not supported in this browser!";
    fb.className = "msg err";
    return;
  }

  if (ACTIVE_REC) {
    try { ACTIVE_REC.stop(); } catch (e) {}
    ACTIVE_REC = null;
    return;
  }

  const recognition = new SpeechRec();
  ACTIVE_REC = recognition;
  const meaningLang = CURRENT_LANG.split(',')[0].trim().toUpperCase().endsWith('_EN') ? 'en-US' : 'hu-HU';
  recognition.lang = (FOR_FIRST && mode !== 'learn') ? meaningLang : t.langCode;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 5;

  micBtn.classList.add('listening');
  micBtn.textContent = t.micListening;
  fb.textContent = "";
  heardEl.textContent = "";

  let gotAnySpeech = false;
  let alreadySolved = false;

  const numMap = { '0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten' };
  const fixWords = (s) => normalize(s).split(' ').map(w => numMap[w] || w).join(' ');

  recognition.onresult = (event) => {
    if (alreadySolved) return;
    gotAnySpeech = true;

    const results = [];
    for (let r = 0; r < event.results.length; r++) {
      for (let i = 0; i < event.results[r].length; i++) results.push(event.results[r][i].transcript);
    }

    const latestText = results[results.length - 1] || results[0];
    heardEl.textContent = `${t.heard} "${latestText}"`;

    let matched = null;
    for (let spoken of results) {
      const cleanSpoken = fixWords(spoken);
      matched = VALID.find(a => {
        const cleanValid = fixWords(a);
        return cleanValid === cleanSpoken || cleanSpoken.split(' ').includes(cleanValid);
      });
      if (matched) break;
    }

    if (matched) {
      alreadySolved = true;
      try { recognition.stop(); } catch (e) {}
      applySpecificRow(matched);
      if (mode === 'quiz-voice') {
        document.querySelectorAll('.q-opt').forEach(b => {
          if (VALID.some(v => fixWords(v) === fixWords(b.textContent))) b.classList.add('correct');
        });
      }
      fb.textContent = VALID.length > 1 ? `${t.correctMulti} (${VALID.join(" / ")})` : t.correctMsg;
      fb.className = "msg ok";
      finishCard();
      return;
    }

    const lastResult = event.results[event.results.length - 1];
    if (lastResult && lastResult.isFinal && !alreadySolved) {
      if (mode === 'quiz-voice') {
        const allBtns = [...document.querySelectorAll('.q-opt')];
        let wrongBtn = null;
        for (let spoken of results) {
          wrongBtn = allBtns.find(b => !b.classList.contains('wrong') && fixWords(b.textContent) === fixWords(spoken));
          if (wrongBtn) break;
        }
        if (wrongBtn) wrongBtn.classList.add('wrong');
      }

      TRIES++;
      const left = 3 - TRIES;
      if (left > 0) {
        fb.textContent = `${t.tryAgain} (${left} ${t.attemptsLeft})`;
        fb.className = "msg err";
      } else {
        fb.textContent = t.outOfTries;
        fb.className = "msg err";
        if (mode === 'quiz-voice') {
          document.querySelectorAll('.q-opt').forEach(b => {
            if (VALID.some(v => fixWords(v) === fixWords(b.textContent))) b.classList.add('correct');
          });
        } else {
          document.getElementById('back').classList.remove('hidden');
        }
        addFailed(LIST[IDX]);
        finishCard();
      }
    }
  };

  recognition.onerror = (e) => {
    if (alreadySolved) return;
    fb.textContent = e.error === 'not-allowed' ? "⚠️ Allow microphone access!" : "⚠️ Didn't catch that, tap again!";
    fb.className = "msg err";
  };

  recognition.onend = () => {
    ACTIVE_REC = null;
    micBtn.classList.remove('listening');
    micBtn.textContent = t.micStart;
    if (!gotAnySpeech && !alreadySolved && !fb.textContent) {
      fb.textContent = "⚠️ No speech detected, try again!";
      fb.className = "msg err";
    }
  };

  recognition.start();
}

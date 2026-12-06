function startListening() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const fb = document.getElementById('feedback');
  const heardEl = document.getElementById('heard-text');
  const micBtn = document.getElementById('btn-mic');
  const mode = document.getElementById('mode').value;

  if (!SpeechRec) {
    fb.textContent = "⚠️ Ez a böngésző nem támogatja a beszédfelismerést!";
    fb.className = "msg err";
    return;
  }

  const recognition = new SpeechRec();
  recognition.lang = EN_FIRST ? 'hu-HU' : 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  micBtn.classList.add('listening');
  micBtn.textContent = "🔴 Figyelek... Mondd ki!";
  fb.textContent = "";
  heardEl.textContent = "";

  recognition.onresult = (event) => {
    const results = [];
    for (let i = 0; i < event.results[0].length; i++) results.push(event.results[0][i].transcript);
    heardEl.textContent = `Ezt hallottam: "${results[0]}"`;

    let matched = null;
    for (let spoken of results) {
      matched = VALID.find(a => normalize(a) === normalize(spoken));
      if (matched) break;
    }

    if (matched) {
      applySpecificRow(matched);
      if (mode === 'quiz-voice') {
        document.querySelectorAll('.q-opt').forEach(b => {
          if (VALID.some(v => normalize(v) === normalize(b.textContent))) b.classList.add('correct');
        });
      }
      fb.textContent = VALID.length > 1 ? `🎉 Szuper kiejtés! (${VALID.join(" / ")})` : "🎉 Szuper, helyes válasz!";
      fb.className = "msg ok";
      finishCard();
      return;
    }

    if (mode === 'quiz-voice') {
      const allBtns = [...document.querySelectorAll('.q-opt')];
      let wrongBtn = null;
      for (let spoken of results) {
        wrongBtn = allBtns.find(b => !b.classList.contains('wrong') && normalize(b.textContent) === normalize(spoken));
        if (wrongBtn) break;
      }
      if (wrongBtn) wrongBtn.classList.add('wrong');
    }

    TRIES++;
    const left = 3 - TRIES;
    if (left > 0) {
      fb.textContent = `❌ Nem egészen, próbáld újra! (${left} lehetőség maradt)`;
      fb.className = "msg err";
    } else {
      fb.textContent = "❌ Elfogyott a 3 próbálkozás! Ezt a végén ismételjük.";
      fb.className = "msg err";
      if (mode === 'quiz-voice') {
        document.querySelectorAll('.q-opt').forEach(b => {
          if (VALID.some(v => normalize(v) === normalize(b.textContent))) b.classList.add('correct');
        });
      } else {
        document.getElementById('back').classList.remove('hidden');
      }
      addFailed(LIST[IDX]);
      finishCard();
    }
  };

  recognition.onerror = (e) => {
    fb.textContent = e.error === 'not-allowed' ? "⚠️ Engedélyezd a mikrofont!" : "⚠️ Nem hallottam tisztán, próbáld újra!";
    fb.className = "msg err";
  };

  recognition.onend = () => {
    micBtn.classList.remove('listening');
    micBtn.textContent = "🎤 Nyomd meg és beszélj!";
  };

  recognition.start();
}

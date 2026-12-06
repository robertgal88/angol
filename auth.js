let CURRENT_USER = null;
let CURRENT_LANG = "Words_EN";

async function doLogin() {
  const u = document.getElementById('login-user').value.trim();
  const p = document.getElementById('login-pass').value.trim();
  const msg = document.getElementById('login-msg');
  const btn = document.getElementById('btn-login');

  if (!u || !p) {
    msg.textContent = "⚠️ Enter username and password!";
    msg.className = "msg err";
    return;
  }

  btn.disabled = true;
  btn.textContent = "Signing in...";
  msg.textContent = "";

  try {
    const url = `${API_URL}?action=login&user=${encodeURIComponent(u)}&pass=${encodeURIComponent(p)}&t=${Date.now()}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.status === 'ok') {
      CURRENT_USER = data;
      localStorage.setItem('lang_trainer_user', JSON.stringify(data));
      initAppAfterLogin();
    } else {
      msg.textContent = "❌ " + (data.message || "Login failed!");
      msg.className = "msg err";
    }
  } catch (e) {
    msg.textContent = "❌ Connection error!";
    msg.className = "msg err";
  }

  btn.disabled = false;
  btn.textContent = "Login";
}

function initAppAfterLogin() {
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');
  document.getElementById('btn-logout').classList.remove('hidden');

  const isAdmin = CURRENT_USER.role === 'admin';
  document.getElementById('user-info-label').textContent = `👤 ${CURRENT_USER.user} (${isAdmin ? 'Admin' : 'Student'})`;

  const optManage = document.getElementById('opt-manage');
  if (isAdmin) optManage.classList.remove('hidden');
  else optManage.classList.add('hidden');

    const langSel = document.getElementById('lang-select');
  langSel.innerHTML = "";
  const langs = CURRENT_USER.langs || ["Words_EN"];

  if (isAdmin) {
    // Adminnak marad a választó, de az első opció az összes engedélyezett lap egyszerre
    if (langs.length > 1) {
      const allOpt = document.createElement('option');
      allOpt.value = langs.join(',');
      allOpt.textContent = "🌍 Combined: All Allowed";
      langSel.appendChild(allOpt);
    }
    langs.forEach(l => {
      const o = document.createElement('option');
      o.value = l;
      o.textContent = "📁 Sheet: " + l.replace('Words_', '');
      langSel.appendChild(o);
    });
    if (langs.length > 1) langSel.classList.remove('hidden');
    else langSel.classList.add('hidden');
    CURRENT_LANG = langs.length > 1 ? langs.join(',') : langs[0];
  } else {
    // Tanulónál elrejtjük a legördülőt, és automatikusan összefűzzük az összes engedélyezett tábláját
    langSel.classList.add('hidden');
    CURRENT_LANG = langs.join(',');
  }

  applyUITexts();
  loadData();
}

function changeLanguage() {
  CURRENT_LANG = document.getElementById('lang-select').value;
  applyUITexts();
  loadData();
}

function logout() {
  localStorage.removeItem('lang_trainer_user');
  CURRENT_USER = null;
  document.getElementById('main-app').classList.add('hidden');
  document.getElementById('btn-logout').classList.add('hidden');
  document.getElementById('login-view').classList.remove('hidden');
  document.getElementById('login-pass').value = "";
  document.getElementById('app-title').textContent = "🌍 Language Trainer";
}


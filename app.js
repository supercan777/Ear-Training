// 옛 주소로 들어온 학생에게 새 주소를 알려 주고 이동시킴
const NEW_HOME = 'https://super-ear-training.pages.dev/', STATS_KEY = 'earTrainingPracticeStats';
const movedAway = location.hostname === 'supercan777.github.io' && navigator.onLine;
if (movedAway) (function () {
  let to = NEW_HOME, left = 10;
  try { const s = JSON.parse(localStorage.getItem(STATS_KEY)); if (s && s.total > 0) to += '#record=' + Number(s.correct) + '-' + Number(s.total); } catch (e) {}
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const box = document.createElement('div'); box.id = 'moved'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '주소 변경 안내');
  box.style.cssText = 'position:fixed;inset:0;z-index:2000;background:#fff;color:#1e293b;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;box-sizing:border-box;word-break:keep-all;line-height:1.6;';
  box.innerHTML = '<h2 style="margin:0 0 12px;font-size:1.7em;">주소가 바뀌었어요</h2><p style="margin:0 0 16px;font-weight:600;color:#475569;">다음부터는 이 주소로 들어와 주세요.</p>'
    + '<p style="margin:0 0 20px;padding:14px 18px;border-radius:12px;background:#eff6ff;color:#1d4f91;font-weight:800;font-size:1.05em;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all;">super-ear-training.pages.dev</p>'
    + (app ? '<p style="margin:0 0 20px;font-weight:600;color:#475569;">지금 쓰는 홈 화면 아이콘은 지우고, 새 주소에서 다시 추가해 주세요.</p>' : '')
    + '<a class="btn primary" style="display:block;width:100%;max-width:300px;box-sizing:border-box;text-decoration:none;font-size:1.05em;padding:16px;">새 주소로 이동</a><p style="margin:14px 0 0;font-size:.9em;color:#475569;"><span></span>초 뒤 자동으로 이동합니다</p>';
  box.querySelector('a').href = to; const n = box.querySelector('span'); n.textContent = left;
  document.body.appendChild(box); document.getElementById('app-container').inert = true;
  const t = setInterval(() => { n.textContent = --left; if (left <= 0) { clearInterval(t); location.replace(to); } }, 1000);
})();
// 옛 주소에서 가져온 연습 기록을 이어 붙임 (새 주소에 기록이 없을 때만)
(function () {
  const m = location.hash.match(/^#record=(\d{1,7})-(\d{1,7})$/); if (!m) return;
  try { if (!localStorage.getItem(STATS_KEY) && +m[1] <= +m[2]) localStorage.setItem(STATS_KEY, JSON.stringify({ total: +m[2], correct: +m[1], last: new Date().toISOString() })); } catch (e) {}
  history.replaceState(null, '', location.pathname);
})();

// 홈 화면 앱: 오프라인 저장, 설치 안내
(function () {
  if (movedAway) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  const ua = navigator.userAgent, KEY = 'earTrainingInstallHidden';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let promptEvent = null;
  const hidden = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };

  const style = document.createElement('style');
  style.textContent = `
#app-tip { display: none; align-items: center; gap: 8px; width: 100%; max-width: 340px; box-sizing: border-box; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 14px; padding: 8px 8px 8px 16px; font-weight: 700; font-size: .9em; color: #1e3a5f; word-break: keep-all; }
#app-tip span { flex: 1; } #app-tip button { min-height: 44px; border: 0; border-radius: 10px; font: inherit; cursor: pointer; padding: 0 14px; background: var(--primary-color); color: #fff; } #app-tip button.x { background: transparent; color: #475569; padding: 0 12px; }
#app-guide { border: 0; border-radius: 20px; padding: 24px; width: min(88vw, 400px); box-sizing: border-box; color: #1e293b; background: #fff; word-break: keep-all; line-height: 1.6; } #app-guide::backdrop { background: rgba(15,23,42,.6); }
#app-guide h3 { margin: 0 0 10px; font-size: 1.25em; } #app-guide ol { margin: 0 0 14px; padding-left: 1.4em; font-weight: 600; } #app-guide li { margin-bottom: 8px; } #app-guide p { margin: 0 0 16px; font-size: .9em; color: #475569; }
#app-offline { display: none; text-align: center; font-size: .85em; font-weight: 700; color: #92400e; background: #fef3c7; padding: 8px 12px; } #app-offline.on { display: block; }`;
  document.head.appendChild(style);

  const el = (tag, id, html) => { const n = document.createElement(tag); n.id = id; n.innerHTML = html; return n; };
  const tip = el('div', 'app-tip', '<span>홈 화면에 추가하면 앱처럼 쓸 수 있어요</span><button type="button" class="go">추가</button><button type="button" class="x" aria-label="안내 닫기">✕</button>');
  document.getElementById('main-menu').appendChild(tip);
  const guide = el('dialog', 'app-guide', ''); document.body.appendChild(guide);
  const off = el('div', 'app-offline', '오프라인입니다. 연습은 그대로 할 수 있어요.'); off.setAttribute('role', 'status');
  document.getElementById('main-topbar').after(off);

  const close = document.querySelector('#settings-menu > button:last-of-type');
  const group = el('div', 'app-setting', '<div class="settings-label">App</div><button type="button" class="btn" style="width:100%;">홈 화면에 추가하기</button>'); group.className = 'settings-group';
  close.before(group);

  function steps() {
    if (inApp) return ['먼저 브라우저로 열어 주세요', [`화면의 <b>⋮</b>, <b>⋯</b> 또는 공유 버튼을 누릅니다`, `<b>${ios ? 'Safari로 열기' : '다른 브라우저로 열기'}</b>를 고릅니다`, '열린 화면에서 이 안내를 다시 누릅니다'], '카카오톡 같은 앱 안에서는 홈 화면에 추가할 수 없습니다.'];
    if (ios) return ['아이폰·아이패드에 추가', ['Safari의 <b>공유</b> 버튼(네모에서 화살표가 나오는 모양)을 누릅니다. 안 보이면 <b>⋯</b>을 먼저 누르세요', '목록을 내려 <b>홈 화면에 추가</b>를 누릅니다', '오른쪽 위 <b>추가</b>를 누릅니다'], '홈 화면에서 처음 열 때 비밀번호를 한 번 더 넣고, 인터넷에 연결된 상태로 열어 주세요. 그다음부터 오프라인에서도 됩니다. 연습 기록은 새로 시작합니다.'];
    if (android) return ['안드로이드에 추가', ['브라우저 오른쪽 위(삼성 인터넷은 아래) <b>메뉴</b>를 누릅니다', '<b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 누릅니다', '<b>설치</b> 또는 <b>추가</b>를 누릅니다'], '한 번 열어 둔 뒤에는 오프라인에서도 됩니다.'];
    return ['컴퓨터에 추가', ['Chrome이나 Edge로 엽니다', '주소창 오른쪽의 <b>설치</b> 아이콘을 누릅니다'], 'Mac의 Safari는 <b>파일 → Dock에 추가</b>를 고르면 됩니다.'];
  }
  async function add() {
    if (promptEvent) { const p = promptEvent; promptEvent = null; p.prompt(); const c = await p.userChoice.catch(() => null); if (c && c.outcome === 'accepted') refresh(true); return; }
    const [title, list, note] = steps();
    guide.innerHTML = `<h3>${title}</h3><ol>${list.map(x => `<li>${x}</li>`).join('')}</ol><p>${note}</p><button type="button" class="btn primary" style="width:100%;">확인</button>`;
    guide.setAttribute('aria-label', title); guide.querySelector('button').onclick = () => guide.close(); guide.showModal();
  }
  function refresh(done) {
    const app = done === true || installed();
    tip.style.display = !app && !hidden() && (ios || android || promptEvent) ? 'flex' : 'none';
    group.style.display = app ? 'none' : '';
  }
  tip.querySelector('.go').onclick = add; group.querySelector('button').onclick = add;
  tip.querySelector('.x').onclick = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} tip.style.display = 'none'; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvent = e; refresh(); });
  addEventListener('appinstalled', () => refresh(true));
  const net = () => off.classList.toggle('on', !navigator.onLine);
  addEventListener('online', net); addEventListener('offline', net); net(); refresh();
})();

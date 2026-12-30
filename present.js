// ================= PRESENTATION MODE =================
// 컴퓨터는 학생에게 보여 주는 큰 화면만 띄우고, 조작은 휴대폰 리모컨으로 함.
let presentOn = false, presentReveal = 'end', presentResult = null, effectOn = false;
const revealedQ = new Set();
const REVEAL_SEC = 4;

(function () {
    const css = `
#present { position: fixed; inset: 0; z-index: 900; background: #0f172a; color: #fff; display: none; flex-direction: column; padding: 4vh 4vw 3vh; box-sizing: border-box; overflow: hidden; word-break: keep-all; }
#present.on { display: flex; }
#present * { box-sizing: border-box; }
#p-top { display: flex; justify-content: space-between; align-items: center; gap: 20px; font-size: clamp(16px, 2.6vh, 30px); font-weight: 800; color: #94a3b8; flex: none; }
#p-main { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 2vh; }
#p-main .q { font-size: clamp(28px, 6vh, 72px); font-weight: 800; color: #93c5fd; }
#p-main .big { font-size: clamp(44px, min(16vh, 10vw), 200px); font-weight: 900; line-height: 1.1; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
#p-main .big.on { color: #20c997; } #p-main .ans { color: #ffeb3b; }
#p-main .sub { font-size: clamp(20px, 4vh, 48px); font-weight: 700; color: #cbd5e1; }
.p-bar { width: min(80vw, 1200px); height: 2vh; border-radius: 1vh; background: #1e293b; overflow: hidden; }
.p-bar i { display: block; height: 100%; background: #4A90E2; transform-origin: left; animation: pfill linear forwards; }
@keyframes pfill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
#p-foot { flex: none; display: flex; flex-direction: column; gap: 2vh; }
#p-wave { width: 100%; height: 14vh; border-radius: 16px; display: block; }
.p-track { display: flex; flex-wrap: wrap; justify-content: center; gap: 1vh 1vw; }
.p-track span { min-width: 7vh; padding: 1vh 1.6vh; border-radius: 1.4vh; background: #1e293b; color: #94a3b8; font-size: clamp(14px, 2.6vh, 30px); font-weight: 800; }
.p-track .done { color: #fff; background: #334155; } .p-track .now { background: #4A90E2; color: #fff; } .p-track b { color: #ffeb3b; margin-left: .5em; }
.p-lobby { display: flex; align-items: center; justify-content: center; gap: 6vw; width: 100%; min-height: 0; }
.p-lobby img { width: min(52vh, 36vw); height: min(52vh, 36vw); background: #fff; padding: 1.6vh; border-radius: 2.4vh; flex: none; }
.p-names { display: flex; flex-wrap: wrap; justify-content: center; gap: 1vh; max-height: 16vh; overflow: hidden; }
.p-names span { background: #1e293b; border-radius: 99px; padding: .8vh 2vh; font-size: clamp(14px, 2.6vh, 28px); font-weight: 700; }
.p-list { display: grid; grid-template-columns: repeat(var(--c), minmax(0, 1fr)); gap: 1.4vh 3vw; width: min(90vw, 1500px); text-align: left; font-weight: 800; font-size: var(--f); font-variant-numeric: tabular-nums; }
.p-list div { display: flex; align-items: baseline; justify-content: space-between; gap: 1em; border-bottom: 2px solid #1e293b; padding-bottom: .6vh; } .p-list div > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .p-list div > span:last-child { color: #ffeb3b; flex: none; }
#p-exit { background: transparent; border: 2px solid #475569; color: #cbd5e1; border-radius: 10px; padding: 8px 14px; font: inherit; font-size: 16px; cursor: pointer; opacity: 0; transition: opacity .2s; }
#present.mouse #p-exit, #p-exit:focus-visible { opacity: 1; }
#present:not(.mouse) { cursor: none; }
`;
    const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    const root = document.createElement('div'); root.id = 'present';
    root.innerHTML = '<div id="p-top"><span id="p-title"></span><span id="p-info"></span><button id="p-exit" type="button">✕ 나가기</button></div><div id="p-main" aria-live="polite"></div><div id="p-foot"><div class="p-track" id="p-track"></div><canvas id="p-wave" width="1000" height="160"></canvas></div>';
    document.body.appendChild(root);

    const $ = id => document.getElementById(id);
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const shown = id => $(id).style.display === 'flex';
    const subject = () => ({ sine10: 'SINE 10-Band', sine31: 'SINE 31-Band', eq: 'EQ 10-Band', fx: 'FX & FILTER' }[currentQuizCategory] || '');
    const answerText = (a, g) => currentQuizCategory === 'eq' ? `${a} Hz (${g > 0 ? '+' : ''}${g} dB)` : currentQuizCategory.startsWith('sine') ? `${a} Hz` : String(a).toUpperCase();
    const effectName = () => effectOn ? (currentQuizCategory === 'eq' ? 'EQ ON' : 'FX ON') : 'ORIGINAL';
    const names = () => Array.from(document.querySelectorAll('#live-student-list .student-badge')).map(b => b.textContent);
    const bar = sec => `<div class="p-bar"><i style="animation-duration:${sec}s"></i></div>`;

    // 같은 문구가 다시 나와도(AGAIN) 진행 막대가 처음부터 시작하도록 상태 변화를 셈
    let phaseN = 0;
    new MutationObserver(() => { phaseN++; if (presentOn) draw(); }).observe($('status'), { childList: true, characterData: true, subtree: true });

    function listHtml(rows) {
        const c = rows.length > 20 ? 3 : rows.length > 8 ? 2 : 1, lines = Math.ceil(rows.length / c);
        return `<div class="p-list" style="--c:${c};${c === 1 ? 'width:min(80vw, 900px);' : ''}--f:min(${Math.min(5, 48 / Math.max(lines, 1) * 0.62).toFixed(2)}vh, ${c === 1 ? 5 : c === 2 ? 2.6 : 1.8}vw)">${rows.map(r => `<div><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('')}</div>`;
    }
    function rightCount(q) { return Object.values(questionResults).filter(r => r[q]).length; }

    function scene() {
        const status = $('status').textContent, people = names();
        if (shown('group-test-view')) return { title: 'GROUP TEST', info: '', wave: false, html:
            `<div class="p-lobby"><img src="${esc($('student-qr').src)}" alt="학생 입장 QR"><div><div class="sub">QR을 찍고 들어오세요</div><div class="q" style="margin-top:3vh">PIN</div><div class="big">${esc(currentRoomPin)}</div><div class="sub">${people.length}명 입장</div></div></div><div class="p-names">${people.map(n => `<span>${esc(n)}</span>`).join('')}</div>` };
        if (shown('generator-view')) return { title: 'SINE GENERATOR', info: '', wave: false, html: `<div class="big ${genOsc ? 'on' : ''}">${genFreq} Hz</div><div class="sub">${esc(genNoteName(genFreq))} · ${genLevelDb} dB${genOsc ? '' : ' · 정지'}</div>` };
        if (!shown('app-view')) return { title: '', info: '', wave: false, html: '<div class="big">Ear Training</div><div class="sub">곧 시작합니다</div>' };

        if (currentMode === 'listen') {
            const what = currentQuizCategory === 'fx' ? (isFxBypassed ? 'ORIGINAL' : (activeFxCategory === 'reverb' ? activeReverbType + ' reverb' : activeFxCategory === 'filter' ? activeFilterType : activeFxCategory).toUpperCase())
                : currentListenFreq ? currentListenFreq + ' Hz' : currentQuizCategory.startsWith('sine') ? (isPlaying ? '1000 Hz' : 'SINE') : 'FLAT';
            const gain = currentQuizCategory === 'eq' && currentListenFreq ? `${targetGain > 0 ? '+' : ''}${targetGain} dB` : '';
            return { title: subject(), info: 'PRACTICE', wave: true, html: `<div class="big ${isPlaying ? 'on' : ''}">${esc(what)}</div><div class="sub">${gain || (isPlaying ? '재생 중' : '정지')}</div>` };
        }
        if (currentMode === 'practice') {
            const base = { title: subject(), info: 'QUIZ', wave: true };
            if (isPracticeActive && shown('answer-display')) return { ...base, wave: false, html: `<div class="q">정답</div><div class="big ans">${esc(answerText(currentPracticeAnswer, currentQuestionGain))}</div>` };
            if (!isPracticeActive) return { ...base, html: '<div class="big">QUIZ</div><div class="sub">곧 시작합니다</div>' };
            if (/^Waiting/.test(status)) return { ...base, html: `<div class="q">몇 Hz일까요?</div><div class="big">잠시 후 한 번 더</div>${bar(3)}` };
            if (!isPlaying) return { ...base, html: '<div class="big">정답은?</div>' };
            if (currentQuizCategory.startsWith('sine')) return { ...base, html: `<div class="q">몇 Hz일까요?</div><div class="big on">듣기 ${(status.match(/\d\/\d/) || [''])[0]}</div>${bar(5)}` };
            return { ...base, html: `<div class="big ${effectOn ? 'on' : ''}">${effectName()}</div>${bar(5)}` };
        }
        // ---- 시험 ----
        const m = status.match(/^\[Q (\d+)\/(\d+)\] (.*?)(?: \((\d+)s\))?$/), base = { title: subject(), info: isGroupMode ? `PIN ${currentRoomPin}` : 'TEST', wave: true, track: true };
        if (isTestCompleted && testAnswers.length) {
            const answers = testAnswers.map((a, i) => [`Q${i + 1}`, answerText(a, testGains[i])]);
            const rank = Object.entries(studentScores).sort((a, b) => b[1] - a[1]);
            const place = s => 1 + rank.filter(r => r[1] > s).length;
            const end = { ...base, wave: false, track: false };
            if (presentResult === 'answers' || (presentResult && !isGroupMode)) return { ...end, html: `<div class="q">정답</div>${listHtml(answers)}` };
            if (presentResult && !rank.length) return { ...end, html: '<div class="big">시험 종료</div><div class="sub">제출된 답이 없습니다</div>' };
            if (presentResult === 'top') return { ...end, html: `<div class="q">🏆 TOP SCORER</div><div class="big ans" style="font-size:min(${rank.filter(r => r[1] === rank[0][1]).length > 3 ? 7 : 14}vh, 9vw)">${esc(rank.filter(r => r[1] === rank[0][1]).map(r => r[0]).join(', '))}</div><div class="sub">${rank[0][1]} / ${totalTestQuestions}</div>` };
            if (presentResult === 'all') return { ...end, html: `<div class="q">전체 점수</div>${listHtml(rank.map(([n, s]) => [`${place(s)}. ${n}`, `${s} / ${totalTestQuestions}`]))}` };
            return { ...end, html: '<div class="big">시험 종료</div><div class="sub">수고하셨습니다. 곧 결과를 공개합니다</div>' };
        }
        if (m) {
            const q = Number(m[1]), sec = Number(m[4]) || 5, head = `<div class="q">Q ${q} / ${m[2]}</div>`;
            if (m[3] === 'Answer') return { ...base, wave: false, html: `${head}<div class="big ans">${esc(answerText(testAnswers[q - 1], testGains[q - 1]))}</div>${isGroupMode ? `<div class="sub">정답 ${rightCount(q)}명 / ${Math.max(people.length, Object.keys(questionResults).length)}명</div>` : ''}${bar(sec)}` };
            const label = /^Playing/.test(m[3]) ? `듣기 ${m[3].match(/\d\/\d/)[0]}` : /^Waiting/.test(m[3]) ? '잠시 후 한 번 더' : /^Time/.test(m[3]) ? '답을 고르세요' : m[3] === 'Applied' ? (currentQuizCategory === 'eq' ? 'EQ ON' : 'FX ON') : 'ORIGINAL';
            return { ...base, html: `${head}<div class="big ${/^(Playing|Applied)/.test(m[3]) ? 'on' : ''}">${label}</div>${bar(sec)}${isGroupMode ? '<div class="sub" id="p-count"></div>' : ''}` };
        }
        if (/^All completed/.test(status)) return { ...base, html: `<div class="big">ORIGINAL</div>${bar(3)}` };
        if (status === 'STOPPED' && testAnswers.length && isExamRunning) return { ...base, html: '<div class="big">일시 정지</div>' };
        return { ...base, track: false, html: `<div class="big">${totalTestQuestions}문제</div><div class="sub">곧 시작합니다${isGroupMode ? ` · ${people.length}명 참여` : ''}</div>` };
    }

    let last = '';
    function draw() {
        const s = scene();
        const track = s.track && testAnswers.length ? testAnswers.map((a, i) => {
            const q = i + 1, open = revealedQ.has(q), cls = i === currentTestQuestion && !/Answer \(/.test($('status').textContent) ? 'now' : i < currentTestQuestion ? 'done' : '';
            return `<span class="${cls}">${q}${open ? `<b>${esc(answerText(a, testGains[i]))}</b>` : cls === 'done' ? ' ✓' : ''}</span>`;
        }).join('') : '';
        const key = [phaseN, s.title, s.info, s.html, track].join('|');
        if (key !== last) {
            last = key; $('p-title').textContent = s.title; $('p-info').textContent = s.info; $('p-main').innerHTML = s.html; $('p-track').innerHTML = track; $('p-wave').style.display = s.wave ? 'block' : 'none';
        }
        const c = $('p-count');
        if (c) { const n = Object.values(currentAnswers).filter(e => e && (typeof e !== 'object' || e.q === currentTestQuestion + 1)).length, t = `${n}명 / ${Math.max(n, names().length)}명 답 제출`; if (c.textContent !== t) c.textContent = t; }
    }
    function wave() {
        if (!presentOn) return;
        const w = $('p-wave');
        if (w.style.display !== 'none') { const x = w.getContext('2d'); x.clearRect(0, 0, 1000, 160); x.drawImage($('rta-canvas'), 0, 0, 1000, 160); }
        requestAnimationFrame(wave);
    }
    let timer = null, lock = null, mouse = null;
    async function awake() { try { if (presentOn && navigator.wakeLock && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
    document.addEventListener('visibilitychange', awake);

    window.setPresentation = function (on) {
        on = !!on; if (on === presentOn) return;
        presentOn = on; root.classList.toggle('on', on); clearInterval(timer);
        const btn = $('present-trigger'); if (btn) btn.setAttribute('aria-pressed', String(on));
        if (on) {
            if ($('settings-menu').classList.contains('open')) toggleSettings();
            last = ''; draw(); timer = setInterval(draw, 150); requestAnimationFrame(wave); awake();
        } else { if (lock) { lock.release().catch(() => {}); lock = null; } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
    };
    // 전체 화면은 컴퓨터에서 직접 클릭할 때만 브라우저가 허용함
    window.openPresentation = function () { window.setPresentation(true); if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };
    $('p-exit').onclick = () => window.setPresentation(false);
    root.addEventListener('dblclick', () => { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); });
    root.addEventListener('mousemove', () => { root.classList.add('mouse'); clearTimeout(mouse); mouse = setTimeout(() => root.classList.remove('mouse'), 2500); });
    document.addEventListener('keydown', e => { if (presentOn && e.key === 'Escape' && !document.fullscreenElement) window.setPresentation(false); });

    // 채점 후 다음 문제로 넘어가기. '문제마다 공개'면 정답을 잠깐 보여 줌
    window.finishQuestion = function (answer, next) {
        const q = currentTestQuestion + 1;
        gradeCurrentQuestion(answer); currentTestQuestion++;
        if (!presentOn || presentReveal !== 'each') return next();
        revealedQ.add(q);
        if (!currentQuizCategory.startsWith('sine')) setEffectActive(false);
        $('status').innerText = `[Q ${q}/${totalTestQuestions}] Answer (${REVEAL_SEC}s)`;
        sequenceTimer = setTimeout(next, REVEAL_SEC * 1000);
    };
})();

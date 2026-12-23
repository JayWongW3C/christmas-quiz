// TV / host screen
const socket = io();
watchForUpdates(socket);
const clock = makeClock();
const $main = document.getElementById('main');
const $next = document.getElementById('nextBtn');
const $back = document.getElementById('backBtn');
const $topLeft = document.getElementById('topLeft');
const $topRight = document.getElementById('topRight');
const $mute = document.getElementById('muteBtn');

makeSnow(document.getElementById('snow'), 40);

let state = null;
let joinUrl = location.origin;
let lastKey = '';
let seenPlayers = new Set();
let timerInterval = null;
let lastTick = null;

// ---------- Sound (simple generated beeps, no files needed) ----------
let audio = null;
let muted = localStorage.getItem('quizMuted') === '1';
$mute.textContent = muted ? '🔇' : '🔊';
$mute.onclick = () => {
  muted = !muted;
  localStorage.setItem('quizMuted', muted ? '1' : '0');
  $mute.textContent = muted ? '🔇' : '🔊';
};
function unlockAudio() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
}
document.addEventListener('click', unlockAudio);
document.addEventListener('keydown', unlockAudio);
function beep(freq, dur = 0.15, delay = 0, type = 'sine', vol = 0.2) {
  if (muted || !audio) return;
  const t = audio.currentTime + delay;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + dur);
}
const sounds = {
  join: () => { beep(880, 0.1); beep(1320, 0.15, 0.08); },
  tick: () => beep(1000, 0.05, 0, 'square', 0.08),
  // One bell-like "ding": a main tone plus two quieter overtones that fade out together
  reveal: () => { beep(1319, 1.4, 0, 'sine', 0.22); beep(2637, 0.9, 0, 'sine', 0.06); beep(3956, 0.5, 0, 'sine', 0.03); },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.3, i * 0.12, 'triangle', 0.18)),
};

// ---------- Sound-round clips ----------
const clip = new Audio();
clip.preload = 'auto';
let clipKey = '';
function playClip(src, loop) {
  clip.loop = loop;
  if (!clip.src.endsWith(src)) clip.src = src;
  clip.currentTime = 0;
  clip.play().catch(() => {
    const b = document.getElementById('replayBtn');
    if (b) b.textContent = '▶ Click to play the clip';
  });
}
function stopClip() {
  clip.pause();
}
function syncClip() {
  const s = state;
  const q = s.question;
  const key = `${s.phase}|${s.roundNumber}|${s.questionNumber}`;
  if (!q || !q.sound || (s.phase !== 'question' && s.phase !== 'reveal')) { stopClip(); clipKey = key; return; }
  if (key === clipKey) return;
  clipKey = key;
  if (s.phase === 'question') playClip(q.sound, true); // repeat until the answer is revealed
  else playClip(q.sound, false); // play once more with the answer showing
}

// ---------- Connection ----------
fetch('/api/network')
  .then((r) => r.json())
  .then(({ ips, port }) => {
    const isLocal = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
    if (isLocal && ips.length) joinUrl = `http://${ips[0]}:${port}`;
    if (state) render(true);
  })
  .catch(() => {});

socket.on('connect', () => {
  const saved = JSON.parse(sessionStorage.getItem('quizHost') || 'null');
  if (saved) {
    socket.emit('host:rejoin', saved, (res) => {
      if (!res || !res.ok) createRoom();
    });
  } else {
    createRoom();
  }
});

function createRoom() {
  socket.emit('host:create', null, (res) => {
    if (res && res.ok) sessionStorage.setItem('quizHost', JSON.stringify({ code: res.code, hostKey: res.hostKey }));
  });
}

socket.on('state', (s) => {
  clock.sync(s.serverNow);
  const prev = state;
  state = s;
  // play sounds on changes
  if (prev) {
    if (s.players.length > prev.players.length) sounds.join();
    if (s.phase === 'reveal' && prev.phase !== 'reveal') sounds.reveal();
    if (s.phase === 'roundIntro' && prev.phase !== 'roundIntro') sounds.fanfare();
    if (s.phase === 'final' && prev.phase !== 'final') sounds.fanfare();
  }
  render();
});

// ---------- Controls ----------
// Locking the answer sheet ends the round's answering for everyone, so check first.
function goNext() {
  if (state && state.phase === 'sheet' && !confirm('Lock everyone\'s answers and start revealing them?')) return;
  socket.emit('host:next');
}
$next.onclick = goNext;
// Back: undo the last step (e.g. pressed Next too soon). Points from that step are taken off again.
function goBack() {
  if (!state || !state.canGoBack) return;
  if (state.phase === 'sheet' && !confirm('Go back? Answers typed so far in this round will be lost.')) return;
  socket.emit('host:back');
}
$back.onclick = goBack;
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
    e.preventDefault();
    if (!$next.disabled) goNext();
  }
  if (e.code === 'ArrowLeft') { e.preventDefault(); goBack(); }
});

// ---------- Rendering ----------
function render(force) {
  const s = state;
  const key = `${s.phase}|${s.roundNumber}|${s.questionNumber}`;
  const samePhase = key === lastKey && !force;
  lastKey = key;

  // Top bar
  $topLeft.innerHTML = s.round
    ? `Round ${s.roundNumber} of ${s.totalRounds} · <b>${esc(s.round.title)}</b>`
    : '🎄 Christmas Quiz';
  $topRight.innerHTML = s.phase === 'lobby' ? '' : `Join: <b>${esc(joinUrl.replace(/^https?:\/\//, ''))}</b> · Code <b>${esc(s.code)}</b>`;

  // Next button
  const isLastQ = s.questionNumber >= s.totalQuestions;
  const isLastRound = s.roundNumber >= s.totalRounds;
  const labels = {
    lobby: 'Start game ▶',
    roundIntro: 'Start round ▶',
    question: s.round && s.round.hidden ? 'Lock answers 🔒' : 'Reveal answer',
    locked: isLastQ ? 'Show the answers ▶' : 'Next question ▶',
    sheet: 'Lock all answers 🔒',
    reveal: isLastQ ? 'Round scores ▶' : s.reviewing ? 'Next answer ▶' : 'Next question ▶',
    roundEnd: isLastRound ? 'Final results 🏆' : 'Next round ▶',
    final: 'Play again 🔁',
  };
  $next.textContent = labels[s.phase];
  $back.hidden = !s.canGoBack;
  $next.disabled = s.phase === 'lobby' && (s.players.length === 0 || s.rounds.every((r) => !r.selected));

  if (s.phase !== 'question') stopTimer();
  syncClip();

  if (s.phase === 'question' && samePhase) return updateAnswered();

  switch (s.phase) {
    case 'lobby': return renderLobby();
    case 'roundIntro': return renderRoundIntro();
    case 'question': return renderQuestion();
    case 'locked': return renderLocked();
    case 'sheet': return renderSheet();
    case 'reveal': return renderReveal();
    case 'roundEnd': return renderRoundEnd();
    case 'final': return renderFinal();
  }
}

function chip(p, extraClass = '', extra = '') {
  const isNew = !seenPlayers.has(p.id);
  seenPlayers.add(p.id);
  return `<span class="chip ${isNew ? 'new' : ''} ${p.connected === false ? 'off' : ''} ${extraClass}" data-id="${esc(p.id)}">${p.avatar} ${esc(p.name)}${extra}</span>`;
}

function renderLobby() {
  const s = state;
  const url = `${joinUrl}/?code=${s.code}`;
  const selectedCount = s.rounds.filter((r) => r.selected).length;
  const questionCount = s.rounds.filter((r) => r.selected).reduce((n, r) => n + r.count, 0);
  $main.innerHTML = `
    <h1 class="title-big lobby-title">🎄 The <span class="accent">Christmas</span> Quiz 🎄</h1>
    <div class="lobby-grid lobby">
      <div class="join-card">
        <div>On your phone, go to</div>
        <div class="url">${esc(joinUrl.replace(/^https?:\/\//, ''))}</div>
        <div>and enter the code</div>
        <div class="code">${esc(s.code)}</div>
        <img src="/api/qr?text=${encodeURIComponent(url)}" alt="QR code to join">
        <div style="font-size:0.8em">…or scan this with your camera</div>
      </div>
      <div style="display:grid; gap:0.6em">
        <div class="panel">
          <h3>Players (${s.players.length})</h3>
          <div class="player-chips">
            ${s.players.length ? s.players.map((p) => chip(p, '', '<span class="x">✕</span>')).join('') : '<span style="opacity:.6">Waiting for players to join…</span>'}
          </div>
          ${s.players.length ? '<div class="hint" style="margin-top:.5em">Click a name to remove that player.</div>' : ''}
        </div>
        <div class="panel">
          <h3>Rounds (${selectedCount} selected · ${questionCount} questions)</h3>
          <ul class="round-list">
            ${s.rounds.map((r) => `
              <li><label><input type="checkbox" data-round="${r.index}" ${r.selected ? 'checked' : ''}>
              <span><b>${esc(r.title)}</b>${r.sound ? ' <small>🔊</small>' : r.picture ? ' <small>🖼️</small>' : r.emoji ? ' <small>😀</small>' : ''}</span></label></li>`).join('')}
          </ul>
        </div>
        <div class="panel timer-panel">
          <b>Time per question:</b>
          ${s.timerChoices.map((t) => `<button class="timer-choice ${t === s.questionSeconds ? 'on' : ''}" data-secs="${t}">${t ? t + 's' : 'No timer'}</button>`).join('')}
          <div class="hint" style="width:100%">${s.questionSeconds === 0
            ? '<b>No timer</b> in any round: questions stay open until you press <b>Reveal answer</b> (or Space). The TV shows who has answered.'
            : 'Moves on early as soon as everyone has locked in. (The sound round always uses 60s.)'}</div>
        </div>
      </div>
    </div>`;

  $main.querySelectorAll('button[data-secs]').forEach((b) => {
    b.onclick = () => socket.emit('host:setTimer', Number(b.dataset.secs));
  });

  $main.querySelectorAll('input[data-round]').forEach((cb) => {
    cb.onchange = () => {
      const picked = [...$main.querySelectorAll('input[data-round]:checked')].map((c) => Number(c.dataset.round));
      socket.emit('host:setRounds', picked);
    };
  });
  $main.querySelectorAll('.chip[data-id]').forEach((c) => {
    c.onclick = () => {
      const name = c.textContent.replace('✕', '').trim();
      if (confirm(`Remove ${name} from the game?`)) socket.emit('host:kick', c.dataset.id);
    };
  });
}

function renderRoundIntro() {
  const s = state;
  $main.innerHTML = `
    <div class="round-num">Round ${s.roundNumber} of ${s.totalRounds}</div>
    <h1 class="title-big">${esc(s.round.title)}</h1>
    <div class="round-sub">${esc(s.round.subtitle)}</div>
    ${s.round.sound
      ? `<div style="font-size:1.6em">🔊 Listen to each clip, then name the <b>film</b>, the <b>actor</b> AND the <b>character</b></div>
         <div style="opacity:.75">${s.totalQuestions} clips · ${secsText(s)} · type your answers · 1 point for each thing you get right</div>`
      : s.round.sheet
      ? `<div style="font-size:1.6em">🔤 Each answer starts with the <b>next letter of the alphabet</b></div>
         <div style="font-size:1.2em">All ${s.totalQuestions} questions are on your phone at once. Answer them in any order, and change any answer as often as you like.</div>
         <div style="opacity:.75"><b>No timer</b> – the host locks the answers when everyone's ready · answers revealed at the end · 1 point each</div>`
      : s.round.hidden
      ? `<div style="font-size:1.6em">🔤 Each answer starts with the <b>next letter of the alphabet</b></div>
         <div style="font-size:1.2em">Stuck? Work out the answers either side of it! Type your answers on your phone.</div>
         <div style="opacity:.75">${s.totalQuestions} questions · ${secsText(s)} · <b>answers are only revealed at the end of the round</b> · 1 point each</div>`
      : s.round.emoji
      ? `<div style="font-size:1.6em">😀 Work out the song from the emojis, then type its <b>title</b></div>
         <div style="opacity:.75">${s.totalQuestions} songs · ${secsText(s)} · the emojis are on your phone too · 1 point for each correct answer</div>`
      : s.round.picture
      ? `<div style="font-size:1.6em">🖼️ Look at each picture, then type which <b>film</b> it's from</div>
         <div style="opacity:.75">${s.totalQuestions} pictures · ${secsText(s)} · the picture is on your phone too · 1 point for each correct answer</div>`
      : `<div style="opacity:.75">${s.totalQuestions} questions · ${secsText(s)} · 1 point for each correct answer</div>`}`;
}

function partHtml(part, reveal) {
  return `<div class="q-options">
    ${part.options.map((o, i) => {
      let cls = '';
      if (reveal) cls = i === part.correct ? 'right' : 'wrong';
      return `<div class="q-option opt-${i} ${cls}">
        <span class="letter">${LETTERS[i]}</span><span>${esc(o)}</span>
        ${reveal ? `<span class="count">${part.counts[i]}</span>` : ''}
      </div>`;
    }).join('')}
  </div>`;
}

// Typed-answer part: before the reveal just the question; after, the right answer and what everyone typed.
function textPartHtml(q, pi, reveal) {
  const part = q.parts[pi];
  if (!reveal) return `<div class="type-box">✍️ Type it on your phone</div>`;
  const rows = q.results.map((r) => {
    const typed = r.choices[pi];
    const ok = r.right[pi];
    return `<button class="typed ${ok ? 'ok' : 'no'}" data-mark="${esc(r.id)}" data-part="${pi}" title="Click to change the mark">
      <span>${ok ? '✅' : '❌'}</span><span>${r.avatar} ${esc(r.name)}:</span><b>${typed === null ? '<i>no answer</i>' : typed === '' ? '<i>blank</i>' : esc(typed)}</b></button>`;
  }).join('');
  return `<div class="answer-text">${esc(part.answerText)}</div><div class="typed-list ${q.results.length > 6 ? (q.parts.length > 2 ? 'tight' : 'many') : ''}">${rows}</div>`;
}

function optionsHtml(q, reveal) {
  const body = (p, i) => (p.type === 'text' ? textPartHtml(q, i, reveal) : partHtml(p, reveal));
  if (q.parts.length === 1) return body(q.parts[0], 0);
  return `<div class="q-parts ${q.parts.length > 2 ? 'three' : ''}" style="grid-template-columns: repeat(${q.parts.length}, 1fr)">
    ${q.parts.map((p, i) => `<div class="q-part"><h3>${i + 1}. ${esc(p.label)}</h3>${body(p, i)}</div>`).join('')}
  </div>`;
}

function bindMarks() {
  $main.querySelectorAll('button[data-mark]').forEach((b) => {
    b.onclick = () => socket.emit('host:toggleMark', { playerId: b.dataset.mark, part: Number(b.dataset.part) });
  });
}

function soundHtml(q, playing) {
  if (!q.sound) return '';
  return `<div class="listen ${playing ? 'playing' : ''}">
    <span class="eq"><i></i><i></i><i></i><i></i><i></i></span>
    <span>${playing ? 'Listen…' : 'Hear it again'}</span>
    <button class="btn" id="replayBtn" style="font-size:.6em">↻ Replay</button>
  </div>`;
}

function imageHtml(q, reveal) {
  if (q.emoji) return `<div class="emoji-clue ${reveal ? 'small' : ''}">${esc(q.emoji)}</div>`;
  if (!q.image) return '';
  return `<img class="q-image ${reveal ? 'small' : ''}" src="${esc(q.image)}" alt="">`;
}

function bindReplay(loop) {
  const b = document.getElementById('replayBtn');
  if (b) b.onclick = () => { playClip(state.question.sound, loop); b.textContent = '↻ Replay'; };
}

function renderQuestion() {
  const s = state;
  const q = s.question;
  $main.innerHTML = `
    <div style="opacity:.8">Question ${s.questionNumber} of ${s.totalQuestions}</div>
    ${q.text ? `<div class="q-text">${esc(q.text)}</div>` : ''}
    ${soundHtml(q, true)}
    ${imageHtml(q, false)}
    <div class="timer" id="timer">
      <svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="bar" id="timerBar" cx="50" cy="50" r="44"/></svg>
      <div class="num" id="timerNum"></div>
    </div>
    ${optionsHtml(q, false)}
    <div class="answered-row" id="answered"></div>`;
  updateAnswered();
  startTimer();
  bindReplay(true);
}

function updateAnswered() {
  const el = document.getElementById('answered');
  if (!el) return;
  const ids = new Set(state.question.answeredIds);
  const who = state.players.filter((p) => ids.has(p.id));
  el.innerHTML = who.length
    ? who.map((p) => `<span class="chip">${p.avatar} ${esc(p.name)} ✓</span>`).join('')
    : '<span style="opacity:.6">Answer on your phones!</span>';
  el.insertAdjacentHTML('beforeend', `<span style="opacity:.6; align-self:center; margin-left:.5em">${who.length}/${state.players.filter((p) => p.connected).length} answered</span>`);
}

function secsText(s) {
  return s.questionSeconds === 0 ? 'no timer' : `${s.round.seconds || s.questionSeconds} seconds each`;
}

function startTimer() {
  stopTimer();
  if (!state.question.seconds) { const t = document.getElementById('timer'); if (t) t.remove(); return; }
  const total = state.question.seconds * 1000;
  const C = 2 * Math.PI * 44;
  const bar = document.getElementById('timerBar');
  bar.style.strokeDasharray = C;
  const update = () => {
    const left = Math.max(0, state.question.endsAt - clock.now());
    const secs = Math.ceil(left / 1000);
    const num = document.getElementById('timerNum');
    if (!num) return stopTimer();
    num.textContent = secs;
    bar.style.strokeDashoffset = C * (1 - left / total);
    document.getElementById('timer').classList.toggle('low', secs <= 5);
    if (secs <= 5 && secs > 0 && secs !== lastTick) { lastTick = secs; sounds.tick(); }
  };
  update();
  timerInterval = setInterval(update, 200);
}
function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  lastTick = null;
}

function boardHtml(players, mini, limit, start = 0) {
  const list = limit ? players.slice(0, limit) : players;
  return `<ol class="board ${mini ? 'mini' : ''}">
    ${list.map((p, i) => `<li style="animation-delay:${i * 0.08}s"><span class="pos">${p.rank}</span><span>${p.avatar}</span><span>${esc(p.name)}</span><span class="score">${p.score.toLocaleString()}</span></li>`).join('')}
  </ol>`;
}

// Answer-sheet round: every question on screen at once, plus how many answers each player has filled in.
function renderSheet() {
  const s = state;
  const sh = s.sheet;
  $main.innerHTML = `
    <div class="sheet-head">✍️ Answer on your phone – change any answer until the host locks them</div>
    <ol class="sheet-list">${sh.questions.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <div class="answered-row">${s.players.map((p) => `<span class="chip">${p.avatar} ${esc(p.name)} <b>${sh.progress[p.id] || 0}/${sh.questions.length}</b></span>`).join('')}</div>`;
}

// Hidden-answers round: after each question, just confirm the answers are saved.
function renderLocked() {
  const s = state;
  const q = s.question;
  const ids = new Set(q.answeredIds);
  $main.innerHTML = `
    <div style="opacity:.8">Question ${s.questionNumber} of ${s.totalQuestions}</div>
    ${q.text ? `<div class="q-text" style="font-size:1.6em">${esc(q.text)}</div>` : ''}
    <div class="big-lock">🔒</div>
    <div class="q-text" style="font-size:1.8em">Answers saved!</div>
    <div style="opacity:.8">The answers will be revealed at the end of the round.</div>
    <div class="answered-row">${s.players.map((p) => `<span class="chip">${p.avatar} ${esc(p.name)} ${ids.has(p.id) ? '✓' : '💤'}</span>`).join('')}</div>`;
}

function renderReveal() {
  const s = state;
  const q = s.question;
  const multi = q.parts.length > 1;
  const got = q.results.filter((r) => r.points > 0).sort((a, b) => b.points - a.points);
  const missed = q.results.filter((r) => r.points === 0);
  const ticks = (r) => (multi ? ' ' + r.right.map((ok) => (ok ? '✅' : '❌')).join('') : '');
  const typed = q.parts.some((p) => p.type === 'text');
  $main.innerHTML = `
    ${s.reviewing ? `<div style="opacity:.8">Answer ${s.questionNumber} of ${s.totalQuestions}</div>` : ''}
    ${q.text ? `<div class="q-text" style="font-size:1.6em">${esc(q.text)}</div>` : ''}
    ${soundHtml(q, false)}
    ${imageHtml(q, true)}
    ${optionsHtml(q, true)}
    ${q.fact ? `<div class="fact">💡 ${esc(q.fact)}</div>` : ''}
    ${typed ? '' : `<div class="reveal-bottom">
      <div class="panel">
        <h3>Who scored? (${got.length} of ${q.results.length})</h3>
        <div class="result-list">
          ${got.map((r) => `<span class="chip got">${r.avatar} ${esc(r.name)}${ticks(r)} <b>+${r.points}</b></span>`).join('') || '<span style="opacity:.7">Nobody! 🙈</span>'}
          ${missed.map((r) => `<span class="chip miss">${r.avatar} ${esc(r.name)}${r.choices.every((c) => c === null) ? ' 💤' : ticks(r)}</span>`).join('')}
        </div>
      </div>
      <div class="panel">
        <h3>Leaderboard</h3>
        ${boardHtml(s.players, true, 5)}
      </div>
    </div>`}
    ${q.parts.some((p) => p.type === 'text') ? '<div class="hint">Marked automatically. Click any answer to change ✅/❌ if it should count.</div>' : ''}`;
  bindReplay(false);
  bindMarks();
}

function renderRoundEnd() {
  const s = state;
  $main.innerHTML = `
    <div class="round-num">End of round ${s.roundNumber}</div>
    <h1 class="title-big" style="font-size:2.4em">Scores after ${esc(s.round.title)}</h1>
    ${boardHtml(s.players, s.players.length > 8, 12)}`;
}

function renderFinal() {
  const s = state;
  const [p1, p2, p3] = s.players;
  const step = (p, n, cls) => p ? `
    <div class="step ${cls}">
      <div class="avatar">${p.avatar}</div>
      <div class="name">${esc(p.name)}</div>
      <div>${p.score.toLocaleString()}</div>
      <div class="block">${p.rank}</div>
    </div>` : '';
  const ties = s.players.filter((p) => p.rank === 1);
  const champ = !p1 ? '' : ties.length > 1
    ? `It's a tie for 1st place between <b>${ties.map((p) => esc(p.name)).join(' and ')}</b>! 🎅`
    : `Merry Christmas, <b>${esc(p1.name)}</b> – you are the Quiz Champion! 🎅`;
  // Everyone after the top 3 is listed beside the podium (not below it), so it all fits on one screen.
  const rest = s.players.slice(3);
  const SHOW = 8;
  $main.innerHTML = `
    <h1 class="title-big final-title">🏆 Final Results 🏆</h1>
    ${champ ? `<div class="final-champ">${champ}</div>` : ''}
    <div class="final-row">
      <div class="podium">${step(p2, 2, 'p2')}${step(p1, 1, 'p1')}${step(p3, 3, 'p3')}</div>
      ${rest.length ? `<div class="final-rest">${boardHtml(rest, true, SHOW)}${rest.length > SHOW ? `<div class="final-more">+ ${rest.length - SHOW} more</div>` : ''}</div>` : ''}
    </div>`;
}

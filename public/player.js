// Phone / player screen
const socket = io();
watchForUpdates(socket);
const clock = makeClock();
const $view = document.getElementById('view');
const $hLeft = document.getElementById('hLeft');
const $hRight = document.getElementById('hRight');

makeSnow(document.getElementById('snow'), 18);

const urlCode = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
let saved = JSON.parse(localStorage.getItem('quizPlayer') || 'null');
if (saved && urlCode && saved.code !== urlCode) saved = null; // new game, new code
let joined = false;
let state = null;
let lastKey = '';
let pending = []; // answers tapped but not yet confirmed by the server
let pendingKey = '';
let typedDraft = []; // what the player has typed so far, kept if the screen redraws

// ---------- Sound-round clips on the phone ----------
const clip = new Audio();
clip.loop = true;
let clipSrc = '';
let clipNeedsTap = false;
let soundReady = false;

// Phones only allow sound after a tap, so "unlock" audio on the first tap anywhere.
function silentWavUrl() {
  const n = 800, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
// Phones count a finished tap (touchend / click) as permission to play sound, so unlock on those.
let audioUnlocked = false;
function unlockOnTap() {
  if (audioUnlocked || clipSrc) return;
  clip.src = silentWavUrl();
  clip.play().then(() => { clip.pause(); audioUnlocked = true; soundReady = true; }).catch(() => {});
}
document.addEventListener('touchend', unlockOnTap, { capture: true });
document.addEventListener('click', unlockOnTap, { capture: true });

function wantClip() {
  const s = state;
  if (!s || s.phase !== 'question' || !s.question || !s.question.sound) return null;
  const done = s.question.myChoices.every((c, i) => c !== null || pending[i] != null);
  return done ? null : s.question.sound;
}
function syncPhoneClip() {
  const src = wantClip();
  if (!src) {
    clip.pause();
    clipNeedsTap = false;
    return;
  }
  if (clipSrc !== src) {
    clipSrc = src;
    clip.src = src;
    clip.loop = true;
    clip.currentTime = 0;
  }
  if (clip.paused) {
    clip.play().then(() => { if (clipNeedsTap) { clipNeedsTap = false; lastKey = ''; render(); } })
      .catch(() => { if (!clipNeedsTap) { clipNeedsTap = true; lastKey = ''; render(); } });
  }
}
function soundControlHtml() {
  const s = state;
  if (!s.question || !s.question.sound) return '';
  if (clipNeedsTap) return '<button class="sound-btn big" id="soundBtn">🔊 Tap here to hear the clip</button>';
  return '<div class="sound-on">🔊 Clip playing – turn your volume up</div>';
}
function bindSoundControl() {
  const b = document.getElementById('soundBtn');
  if (!b) return;
  b.onclick = () => {
    clip.play().then(() => { clipNeedsTap = false; lastKey = ''; render(); }).catch(() => {});
  };
}

// The sound round intro asks everyone to tap once, so their phone is allowed to play the clips.
function unlockSound() {
  if (!clipSrc) clip.src = silentWavUrl();
  return clip.play().then(() => { if (!clipSrc) clip.pause(); soundReady = true; });
}

// ---------- Keep the phone screen awake while playing ----------
let wakeLock = null;
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    }
  } catch (e) { /* not supported – fine */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && joined) keepAwake();
});

// ---------- Joining ----------
function showJoinForm(error = '') {
  joined = false;
  state = null;
  lastKey = '';
  $hRight.textContent = '';
  $view.innerHTML = `
    <div class="big-emoji">🎅</div>
    <h1>Join the Quiz</h1>
    <form id="joinForm" style="display:grid; gap:12px">
      <input class="code-input" id="code" maxlength="4" placeholder="ROOM CODE" autocomplete="off" autocapitalize="characters" value="${esc(urlCode || (saved && saved.code) || '')}">
      <input id="name" maxlength="14" placeholder="Your name" autocomplete="off" value="${esc((saved && saved.name) || localStorage.getItem('quizName') || '')}">
      <button class="btn" type="submit">Join game</button>
      <div class="error" id="err">${esc(error)}</div>
    </form>
    <div class="muted" style="font-size:.85em">The room code is shown on the TV.</div>`;
  const form = document.getElementById('joinForm');
  const codeEl = document.getElementById('code');
  const nameEl = document.getElementById('name');
  (codeEl.value ? nameEl : codeEl).focus();
  form.onsubmit = (e) => {
    e.preventDefault();
    const code = codeEl.value.trim().toUpperCase();
    const name = nameEl.value.trim();
    if (code.length !== 4) return (document.getElementById('err').textContent = 'The room code is 4 letters.');
    if (!name) return (document.getElementById('err').textContent = 'Please enter your name.');
    localStorage.setItem('quizName', name);
    join(code, name, null);
  };
}

function join(code, name, playerId) {
  socket.emit('player:join', { code, name, playerId }, (res) => {
    if (!res || !res.ok) {
      localStorage.removeItem('quizPlayer');
      saved = null;
      return showJoinForm(playerId ? 'That game has ended. Enter the new code from the TV.' : (res && res.error) || 'Could not join.');
    }
    saved = { code: res.code, playerId: res.playerId, name };
    localStorage.setItem('quizPlayer', JSON.stringify(saved));
    joined = true;
    keepAwake();
  });
}

socket.on('connect', () => {
  if (saved && saved.playerId) join(saved.code, saved.name, saved.playerId);
  else if (!joined) showJoinForm();
});

socket.on('disconnect', () => {
  if (joined) $hRight.textContent = '⚠️ Reconnecting…';
});

socket.on('kicked', () => {
  localStorage.removeItem('quizPlayer');
  saved = null;
  showJoinForm('You were removed from the game by the host.');
});

socket.on('state', (s) => {
  clock.sync(s.serverNow);
  state = s;
  render();
});

// ---------- Rendering ----------
function render() {
  const s = state;
  const q = s.question;
  $hLeft.innerHTML = `${s.me.avatar} <b>${esc(s.me.name)}</b>`;
  $hRight.innerHTML = s.phase === 'lobby' ? `Room ${esc(s.code)}` : `${s.me.score} pt${s.me.score === 1 ? '' : 's'}`;

  // Only redraw when something that matters to this phone changes, so taps are never interrupted.
  const qKey = [s.phase, s.roundNumber, s.questionNumber].join('|');
  if (qKey !== pendingKey) { pending = []; typedDraft = []; pendingKey = qKey; }
  syncPhoneClip();
  const key = [qKey, q ? JSON.stringify(q.myChoices) : '', pending.join(','), s.me.score, s.phase === 'lobby' ? s.playerCount : '', clipNeedsTap, soundReady].join('|');
  if (key === lastKey) return;
  lastKey = key;

  switch (s.phase) {
    case 'lobby':
      $view.innerHTML = `
        <div class="big-emoji">${s.me.avatar}</div>
        <h1>You're in, ${esc(s.me.name)}!</h1>
        <div class="muted">${s.playerCount} player${s.playerCount === 1 ? '' : 's'} joined.<br>Look at the TV – the game will start soon.</div>
        <div class="muted" style="font-size:.85em">Tip: keep this page open. If your screen locks, just reopen it and you'll rejoin automatically.</div>`;
      break;

    case 'roundIntro':
      $view.innerHTML = `
        <div class="muted">Round ${s.roundNumber} of ${s.totalRounds}</div>
        <h1>${esc(s.round.title)}</h1>
        <div class="big-emoji">🎄</div>
        <div class="muted">${s.round.sound ? '🔊 Listen to each clip, then type your answers. 1 point for each one you get right!' : s.round.picture ? '🖼️ A picture will appear here and on the TV. Type which film it\'s from!' : s.round.emoji ? '😀 Some emojis will appear here and on the TV. Type the song title!' : s.round.sheet ? '🔤 Each answer starts with the next letter of the alphabet. All the questions will appear here at once – no timer, and you can change your answers until the host locks them!' : s.round.hidden ? '🔤 Each answer starts with the next letter of the alphabet. Answers are revealed at the end of the round!' : 'Get ready! 1 point for each correct answer.'}</div>
        ${s.round.sound ? (soundReady
          ? '<div class="sound-on">✅ Sound is on. Turn your volume up!</div>'
          : '<button class="sound-btn big" id="unlockBtn">🔊 Tap here to turn on sound</button>') : ''}`;
      { const u = document.getElementById('unlockBtn');
        if (u) u.onclick = () => unlockSound().then(() => { lastKey = ''; render(); }).catch(() => { u.textContent = '🔊 Tap again to turn on sound'; }); }
      break;

    case 'question': {
      const chosen = q.parts.map((_, i) => (q.myChoices[i] ?? pending[i] ?? null));
      const nextPart = chosen.findIndex((c) => c === null);
      const multi = q.parts.length > 1;
      const shown = (part, c) => (part.type === 'text' ? (c ? esc(c) : '<i>(blank)</i>') : `${LETTERS[c]}: ${esc(part.options[c])}`);
      const summary = multi
        ? `<div class="part-summary">${q.parts.map((part, i) => chosen[i] === null ? '' : `<div><span class="muted">${esc(part.label)}</span><br><b>${shown(part, chosen[i])}</b></div>`).join('')}</div>`
        : '';
      if (nextPart === -1) {
        $view.innerHTML = `
          <div class="muted">Question ${s.questionNumber} of ${s.totalQuestions}</div>
          ${multi || q.parts[0].type === 'text' ? summary || `<div class="part-summary"><div><b>${shown(q.parts[0], chosen[0])}</b></div></div>` : `<div class="answer-btn opt-${chosen[0]}" style="justify-content:center"><span class="letter">${LETTERS[chosen[0]]}</span>${esc(q.parts[0].options[chosen[0]])}</div>`}
          <div class="big-emoji">🔒</div>
          <h1>Answer${multi ? 's' : ''} locked in!</h1>
          <div class="muted">Look at the TV…</div>`;
        break;
      }
      if (q.parts.some((pt) => pt.type === 'text')) {
        $view.innerHTML = `
          <div class="muted">Question ${s.questionNumber} of ${s.totalQuestions}</div>
          ${q.text ? `<div class="q-small">${esc(q.text)}</div>` : ''}
          ${q.image ? `<img class="q-image-phone" src="${esc(q.image)}" alt="">` : ''}
          ${q.emoji ? `<div class="emoji-clue-phone">${esc(q.emoji)}</div>` : ''}
          ${soundControlHtml()}
          <form class="type-form" id="typeForm" autocomplete="off">
            ${q.parts.map((pt, i) => pt.type === 'text'
              ? `<label for="t${i}">${multi ? `${i + 1}. ` : ''}${esc(pt.label)}</label>
                 <input id="t${i}" data-part="${i}" maxlength="60" placeholder="Type your answer" autocapitalize="words" autocorrect="off" spellcheck="false" value="${esc(typedDraft[i] || '')}">`
              : '').join('')}
            <button class="btn" type="submit">Lock in answer${multi ? 's' : ''} 🔒</button>
            <div class="muted" style="font-size:.85em; text-align:center">Don't worry about small spelling mistakes.</div>
          </form>`;
        bindSoundControl();
        const form = document.getElementById('typeForm');
        form.querySelectorAll('input').forEach((inp) => {
          inp.oninput = () => { typedDraft[Number(inp.dataset.part)] = inp.value; };
        });
        form.onsubmit = (e) => {
          e.preventDefault();
          const inputs = [...form.querySelectorAll('input')];
          if (inputs.every((inp) => !inp.value.trim()) && !confirm('Lock in with no answers?')) return;
          if (inputs.some((inp) => !inp.value.trim()) && inputs.some((inp) => inp.value.trim()) && !confirm('One answer is blank. Lock in anyway?')) return;
          inputs.forEach((inp) => {
            const i = Number(inp.dataset.part);
            pending[i] = inp.value.trim();
            socket.emit('player:answer', { part: i, text: inp.value.trim() });
          });
          if (navigator.vibrate) navigator.vibrate(30);
          document.activeElement && document.activeElement.blur();
          syncPhoneClip();
          lastKey = '';
          render();
        };
        break;
      }
      const part = q.parts[nextPart];
      $view.innerHTML = `
        <div class="muted">Question ${s.questionNumber} of ${s.totalQuestions}</div>
        ${q.text ? `<div class="q-small">${esc(q.text)}</div>` : ''}
        ${soundControlHtml()}
        ${summary}
        ${part.label ? `<div class="part-label">${multi ? `${nextPart + 1} of ${q.parts.length}: ` : ''}${esc(part.label)}</div>` : ''}
        <div class="answers">
          ${part.options.map((o, i) => `<button class="answer-btn opt-${i}" data-i="${i}"><span class="letter">${LETTERS[i]}</span><span>${esc(o)}</span></button>`).join('')}
        </div>`;
      bindSoundControl();
      $view.querySelectorAll('.answer-btn').forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.i);
          pending[nextPart] = i;
          if (navigator.vibrate) navigator.vibrate(30);
          socket.emit('player:answer', { part: nextPart, choice: i });
          syncPhoneClip();
          lastKey = '';
          render();
        };
      });
      break;
    }

    case 'sheet': {
      // Answer sheet: all questions at once. Each answer saves as you type and can be changed until the host locks them.
      const sh = s.sheet;
      $view.innerHTML = `
        <div class="muted">🔤 Each answer starts with the next letter of the alphabet</div>
        <div class="muted" style="font-size:.85em">Answer in any order. Your answers save as you type – change them as often as you like until the host locks them.</div>
        <form class="type-form sheet-form" id="sheetForm" autocomplete="off">
          ${sh.questions.map((t, i) => `
            <label for="s${i}"><span class="sheet-num">${i + 1}.</span> ${esc(t)}</label>
            <input id="s${i}" data-i="${i}" maxlength="60" placeholder="Type your answer" autocapitalize="words" autocorrect="off" spellcheck="false" value="${esc(sh.mine[i] || '')}">
            <div class="sheet-saved" id="saved${i}">${sh.mine[i] ? '✓ Saved' : ''}</div>`).join('')}
        </form>
        <div class="muted" style="font-size:.85em; text-align:center">Look at the TV when you're done – the host will lock the answers.</div>`;
      const timers = {};
      const save = (inp) => {
        const i = Number(inp.dataset.i);
        clearTimeout(timers[i]);
        socket.emit('player:sheet', { index: i, text: inp.value.trim() });
        const tag = document.getElementById('saved' + i);
        if (tag) tag.textContent = inp.value.trim() ? '✓ Saved' : '';
      };
      $view.querySelectorAll('#sheetForm input').forEach((inp) => {
        inp.oninput = () => {
          const i = Number(inp.dataset.i);
          const tag = document.getElementById('saved' + i);
          if (tag) tag.textContent = 'Saving…';
          clearTimeout(timers[i]);
          timers[i] = setTimeout(() => save(inp), 400);
        };
        inp.onchange = () => save(inp);
        inp.onkeydown = (e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          save(inp);
          const nextInp = document.getElementById('s' + (Number(inp.dataset.i) + 1));
          if (nextInp) nextInp.focus(); else inp.blur();
        };
      });
      document.getElementById('sheetForm').onsubmit = (e) => e.preventDefault();
      break;
    }

    case 'locked':
      $view.innerHTML = `
        <div class="muted">Question ${s.questionNumber} of ${s.totalQuestions}</div>
        <div class="big-emoji">🔒</div>
        <h1>Answer saved</h1>
        ${q.myChoices.some((c) => c !== null) ? `<div class="part-summary"><div><span class="muted">You typed</span><br><b>${esc(q.myChoices[0] || '(blank)')}</b></div></div>` : '<div class="muted">No answer this time.</div>'}
        <div class="muted">All the answers are revealed at the end of the round.</div>`;
      break;

    case 'reveal': {
      const multi = q.parts.length > 1;
      const answeredAny = q.myChoices.some((c) => c !== null);
      const rightCount = q.myRight.filter(Boolean).length;
      let cls, title, emoji;
      if (!answeredAny) { cls = 'slow'; title = "Time's up!"; emoji = '⏰'; }
      else if (rightCount === q.parts.length) { cls = 'good'; title = multi ? 'Both right!' : 'Correct!'; emoji = '🎉'; }
      else if (rightCount > 0) { cls = 'good'; title = `${rightCount} of ${q.parts.length} right`; emoji = '👍'; }
      else { cls = 'bad'; title = 'Wrong!'; emoji = '🙈'; }
      const answerLines = q.parts.map((part, i) =>
        `<div>${multi ? `${q.myRight[i] ? '✅' : '❌'} ${esc(part.label)} ` : 'The answer was '}<b>${esc(part.type === 'text' ? part.answerText : part.options[part.correct])}</b>${part.type === 'text' && q.myChoices[i] ? `<br><small>You typed: ${esc(q.myChoices[i])}</small>` : ''}</div>`).join('');
      $view.innerHTML = `
        <div class="result ${cls}">
          <div class="big-emoji">${emoji}</div>
          <div>${title}</div>
          ${q.myPoints ? `<div>+${q.myPoints} point${q.myPoints === 1 ? '' : 's'}</div>` : ''}
        </div>
        <div class="muted" style="display:grid; gap:6px">${answerLines}</div>
        <div class="score-line">You're <b>${s.me.tied ? 'joint ' : ''}${ordinal(s.me.rank)}</b> of ${s.playerCount} with <b>${s.me.score}</b> point${s.me.score === 1 ? '' : 's'}</div>`;
      break;
    }

    case 'roundEnd':
      $view.innerHTML = `
        <div class="muted">End of round ${s.roundNumber}</div>
        <div class="big-emoji">${medal(s.me.rank)}</div>
        <h1>You're ${s.me.tied ? 'joint ' : ''}${ordinal(s.me.rank)}</h1>
        <div class="score-line">${s.me.score} point${s.me.score === 1 ? '' : 's'}</div>
        <div class="muted">Scores are on the TV.</div>`;
      break;

    case 'final':
      $view.innerHTML = `
        <div class="big-emoji">${medal(s.me.rank)}</div>
        <h1>You finished ${s.me.tied ? 'joint ' : ''}${ordinal(s.me.rank)}!</h1>
        <div class="score-line">${s.me.score} point${s.me.score === 1 ? '' : 's'}</div>
        <div class="muted">${s.me.rank === 1 ? 'Quiz Champion! 🎅' : 'Merry Christmas! 🎄'}</div>`;
      break;
  }
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function medal(rank) {
  return ['🥇', '🥈', '🥉'][rank - 1] || '🎄';
}

// Christmas Quiz – game server
// Run with:  npm start   then open http://localhost:3000/host on the TV/laptop.

const path = require('path');
const os = require('os');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const ROUNDS = require('./questions');

const PORT = process.env.PORT || 3000;
const TIMER_CHOICES = [30, 45, 60, 90, 0]; // 0 = no timer: the host moves every question on
const POINTS_PER_ANSWER = 1;
const DEFAULT_SECONDS = Number(process.env.QUESTION_SECONDS) || 60;
const MAX_PLAYERS = 24;
const AVATARS = ['🎅', '🤶', '🦌', '⛄', '🎄', '🎁', '🍪', '🔔', '🧝', '🐧', '❄️', '⭐', '🧦', '🍬', '🥧', '🕯️', '🦃', '🍷', '🎿', '🛷', '🧸', '🎺', '🌟', '🐻‍❄️'];

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// A new id every time the server starts (e.g. after an update). Open pages compare it
// and reload themselves if the quiz has been updated since they were loaded.
const BUILD_ID = Date.now().toString(36);

// Always check for the newest version of the page files, so an update is never half-loaded.
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache'),
}));
app.get('/host', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'public', 'host.html'));
});

// Addresses on the local network, so phones on the same Wi-Fi can find the laptop.
app.get('/api/network', (req, res) => {
  const ips = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family === 'IPv4' && !ni.internal) ips.push(ni.address);
    }
  }
  res.json({ ips, port: PORT });
});

app.get('/api/qr', async (req, res) => {
  const text = String(req.query.text || '').slice(0, 300);
  if (!text) return res.status(400).end();
  const svg = await QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#0b2e1d', light: '#ffffff' } });
  res.type('image/svg+xml').send(svg);
});

// ------------------------------------------------------------
// Rooms
// ------------------------------------------------------------
const rooms = new Map();

function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code;
  do {
    code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function randomId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createRoom() {
  const room = {
    code: makeCode(),
    hostKey: randomId(),
    hostSocketId: null,
    players: new Map(),
    selectedRounds: ROUNDS.map((_, i) => i),
    questionSeconds: DEFAULT_SECONDS,
    phase: 'lobby',
    roundLog: [],
    reviewing: false,
    sheet: null,
    history: [], // saved states for the host's Back button
    roundPos: 0,
    qIndex: 0,
    question: null,
    answers: new Map(),
    timer: null,
    lastActive: Date.now(),
  };
  rooms.set(room.code, room);
  return room;
}

function currentRound(room) {
  return ROUNDS[room.selectedRounds[room.roundPos]];
}

// Players on the same score share a position (e.g. two players can both be 2nd).
function standings(room) {
  const list = [...room.players.values()]
    .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, connected: p.connected }))
    .sort((a, b) => b.score - a.score);
  list.forEach((p) => (p.rank = 1 + list.filter((o) => o.score > p.score).length));
  return list;
}

// ---------- Marking typed answers ----------
function normalise(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '');
}
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}
// Right if it matches the answer or an accepted alternative, allowing small typos.
function isTextMatch(typed, part) {
  const t = normalise(typed);
  if (!t) return false;
  return [part.answer, ...(part.accept || [])].some((ok) => {
    const n = normalise(ok);
    const allowed = n.length <= 4 ? 0 : n.length <= 8 ? 1 : n.length <= 14 ? 2 : 3;
    return editDistance(t, n) <= allowed || t.replace(/ /g, '') === n.replace(/ /g, '');
  });
}

// Every question is made of one or more "parts" (normal questions have one;
// sound questions have two: the film and the character).
function questionParts(q) {
  if (q.parts) return q.parts.map((p) => ({ ...p, type: p.options ? 'choice' : 'text' }));
  return [{ type: 'choice', label: '', options: q.options, answer: q.answer }];
}

function publicQuestion(room) {
  const q = room.question;
  return {
    text: q.text,
    sound: q.sound,
    image: q.image,
    emoji: q.emoji,
    endsAt: q.endsAt,
    seconds: q.seconds,
    parts: q.parts.map((p) => (p.type === 'text' ? { type: 'text', label: p.label } : { type: 'choice', label: p.label, options: p.options })),
  };
}

function isDone(room, a) {
  return !!a && a.choices.every((c) => c !== null);
}

// What the TV sees
function hostView(room) {
  const round = room.phase === 'lobby' ? null : currentRound(room);
  const view = {
    serverNow: Date.now(),
    code: room.code,
    phase: room.phase,
    players: standings(room),
    rounds: ROUNDS.map((r, i) => ({
      index: i, title: r.title, subtitle: r.subtitle, sound: r.type === 'sound', picture: r.type === 'picture', emoji: r.type === 'emoji', hidden: !!r.hideAnswers,
      count: r.questions.length, selected: room.selectedRounds.includes(i),
    })),
    roundNumber: room.roundPos + 1,
    totalRounds: room.selectedRounds.length,
    round: round ? { title: round.title, subtitle: round.subtitle, sound: round.type === 'sound', picture: round.type === 'picture', emoji: round.type === 'emoji', hidden: !!round.hideAnswers, sheet: !!round.sheet, seconds: round.seconds || null } : null,
    questionNumber: room.qIndex + 1,
    totalQuestions: round ? round.questions.length : 0,
    questionSeconds: room.questionSeconds,
    timerChoices: TIMER_CHOICES,
    reviewing: !!room.reviewing,
    canGoBack: room.phase !== 'lobby' && room.history.length > 0,
  };
  if (room.phase === 'sheet' && room.sheet) {
    view.sheet = {
      questions: room.sheet.questions.map((q) => q.text),
      progress: Object.fromEntries([...room.sheet.answers].map(([pid, list]) => [pid, list.filter((t) => t && t.trim()).length])),
    };
  }
  if (room.question && (room.phase === 'question' || room.phase === 'reveal' || room.phase === 'locked')) {
    view.question = publicQuestion(room);
    view.question.answeredIds = [...room.answers.entries()].filter(([, a]) => isDone(room, a)).map(([id]) => id);
    if (room.phase === 'reveal') {
      view.question.fact = room.question.fact;
      view.question.parts.forEach((part, pi) => {
        const full = room.question.parts[pi];
        if (full.type === 'text') {
          part.answerText = full.answer;
        } else {
          part.correct = full.correct;
          part.counts = part.options.map((_, i) => [...room.answers.values()].filter((a) => a.choices[pi] === i).length);
        }
      });
      view.question.results = [...room.players.values()].map((p) => {
        const a = room.answers.get(p.id);
        return {
          id: p.id, name: p.name, avatar: p.avatar,
          choices: a ? a.choices : room.question.parts.map(() => null),
          right: a ? a.right : room.question.parts.map(() => false),
          points: a ? a.points : 0,
        };
      });
    }
  }
  return view;
}

// What each phone sees
function playerView(room, player) {
  const round = room.phase === 'lobby' ? null : currentRound(room);
  const all = standings(room);
  const view = {
    serverNow: Date.now(),
    code: room.code,
    phase: room.phase,
    me: { id: player.id, name: player.name, avatar: player.avatar, score: player.score, rank: all.find((p) => p.id === player.id).rank, tied: all.filter((p) => p.score === player.score).length > 1 },
    playerCount: all.length,
    round: round ? { title: round.title, sound: round.type === 'sound', picture: round.type === 'picture', emoji: round.type === 'emoji', hidden: !!round.hideAnswers, sheet: !!round.sheet } : null,
    roundNumber: room.roundPos + 1,
    totalRounds: room.selectedRounds.length,
    questionNumber: room.qIndex + 1,
    totalQuestions: round ? round.questions.length : 0,
    reviewing: !!room.reviewing,
  };
  if (room.phase === 'sheet' && room.sheet) {
    view.sheet = { questions: room.sheet.questions.map((q) => q.text), mine: room.sheet.answers.get(player.id) || [] };
  }
  if (room.question && (room.phase === 'question' || room.phase === 'reveal' || room.phase === 'locked')) {
    const mine = room.answers.get(player.id);
    view.question = publicQuestion(room);
    view.question.myChoices = mine ? mine.choices : room.question.parts.map(() => null);
    if (room.phase === 'reveal') {
      view.question.parts.forEach((part, pi) => {
        const full = room.question.parts[pi];
        if (full.type === 'text') part.answerText = full.answer;
        else part.correct = full.correct;
      });
      view.question.myRight = mine ? mine.right : room.question.parts.map(() => false);
      view.question.myPoints = mine ? mine.points : 0;
    }
  }
  return view;
}

function broadcast(room) {
  room.lastActive = Date.now();
  if (room.hostSocketId) io.to(room.hostSocketId).emit('state', hostView(room));
  for (const p of room.players.values()) {
    if (p.socketId) io.to(p.socketId).emit('state', playerView(room, p));
  }
}

function clearTimer(room) {
  if (room.timer) clearTimeout(room.timer);
  room.timer = null;
}

// Turn a question from questions.js into the form the game uses (options shuffled).
function buildQuestion(q, seconds) {
  const parts = questionParts(q).map((p) => {
    if (p.type === 'text') return { type: 'text', label: p.label || '', answer: p.answer, accept: p.accept || [] };
    const options = shuffle(p.options);
    return { type: 'choice', label: p.label || '', options, correct: options.indexOf(p.answer) };
  });
  return { text: q.q || '', sound: q.sound || null, image: q.image || null, emoji: q.emoji || null, parts, fact: q.fact || '', startedAt: Date.now(), seconds, endsAt: Date.now() + seconds * 1000 };
}

// "Answer sheet" rounds: every question at once, no timer, answers can be changed until the host locks them.
function startSheet(room) {
  clearTimer(room);
  const round = currentRound(room);
  room.sheet = { questions: round.questions.map((q) => buildQuestion(q, 0)), answers: new Map() };
  room.question = null;
  room.phase = 'sheet';
  broadcast(room);
}

function lockSheet(room) {
  const sheet = room.sheet;
  room.roundLog = sheet.questions.map((question, qi) => {
    const answers = new Map();
    for (const [pid, list] of sheet.answers) {
      const text = (list[qi] || '').trim();
      if (!text) continue;
      const right = [isTextMatch(text, question.parts[0])];
      const partPoints = right.map((ok) => (ok ? POINTS_PER_ANSWER : 0));
      answers.set(pid, { choices: [text], at: [null], right, partPoints, points: partPoints[0] });
    }
    return { question, answers, qIndex: qi };
  });
  room.sheet = null;
  room.reviewPos = 0;
  showReview(room);
}

function startQuestion(room) {
  clearTimer(room);
  const round = currentRound(room);
  const q = round.questions[room.qIndex];
  // No timer (0) applies to every round, including ones with their own fixed time.
  const seconds = room.questionSeconds === 0 ? 0 : round.seconds || room.questionSeconds;
  const parts = questionParts(q).map((p) => {
    if (p.type === 'text') return { type: 'text', label: p.label || '', answer: p.answer, accept: p.accept || [] };
    const options = shuffle(p.options);
    const correct = options.indexOf(p.answer);
    if (correct === -1) console.warn(`WARNING: answer "${p.answer}" not in options for: ${q.q || q.sound}`);
    return { type: 'choice', label: p.label || '', options, correct };
  });
  room.question = {
    text: q.q || '',
    sound: q.sound || null,
    image: q.image || null,
    emoji: q.emoji || null,
    parts,
    fact: q.fact || '',
    startedAt: Date.now(),
    seconds,
    endsAt: seconds ? Date.now() + seconds * 1000 : null,
  };
  room.answers = new Map();
  room.phase = 'question';
  if (seconds) room.timer = setTimeout(() => reveal(room), seconds * 1000 + 500);
  broadcast(room);
}

function reveal(room) {
  if (room.phase !== 'question') return;
  saveHistory(room);
  clearTimer(room);
  for (const [pid, a] of room.answers) {
    a.right = room.question.parts.map((part, pi) =>
      part.type === 'text' ? isTextMatch(a.choices[pi], part) : a.choices[pi] === part.correct);
    a.partPoints = a.right.map((ok) => (ok ? POINTS_PER_ANSWER : 0)); // 1 point for each correct answer
    a.points = a.partPoints.reduce((x, y) => x + y, 0);
    const p = room.players.get(pid);
    if (p && !currentRound(room).hideAnswers) p.score += a.points;
  }
  if (currentRound(room).hideAnswers) {
    // Answers stay secret until the end of the round: save the marks for later.
    room.roundLog.push({ question: room.question, answers: room.answers, qIndex: room.qIndex });
    room.phase = 'locked';
  } else {
    room.phase = 'reveal';
  }
  broadcast(room);
}

// End of a "hidden answers" round: show each saved question's answer in turn, scoring it as it's shown.
function showReview(room) {
  const entry = room.roundLog[room.reviewPos];
  room.question = entry.question;
  room.answers = entry.answers;
  room.qIndex = entry.qIndex;
  for (const [pid, a] of room.answers) {
    const p = room.players.get(pid);
    if (p) p.score += a.points;
  }
  room.reviewing = true;
  room.phase = 'reveal';
  broadcast(room);
}

function allAnswered(room) {
  const active = [...room.players.values()].filter((p) => p.connected);
  return active.length > 0 && active.every((p) => isDone(room, room.answers.get(p.id)));
}

// ---------- Back button ----------
// Before every move forward, save a copy of the game so the host can step back to it.
const HISTORY_LIMIT = 50;
function saveHistory(room) {
  room.history.push(structuredClone({
    phase: room.phase, roundPos: room.roundPos, qIndex: room.qIndex, question: room.question, answers: room.answers,
    roundLog: room.roundLog, reviewing: room.reviewing, reviewPos: room.reviewPos, sheet: room.sheet,
    scores: Object.fromEntries([...room.players].map(([id, p]) => [id, p.score])),
  }));
  if (room.history.length > HISTORY_LIMIT) room.history.shift();
}

function goBack(room) {
  const snap = room.history.pop();
  if (!snap) return;
  clearTimer(room);
  Object.assign(room, {
    phase: snap.phase, roundPos: snap.roundPos, qIndex: snap.qIndex, question: snap.question, answers: snap.answers,
    roundLog: snap.roundLog, reviewing: snap.reviewing, reviewPos: snap.reviewPos, sheet: snap.sheet,
  });
  for (const [id, p] of room.players) p.score = snap.scores[id] || 0;
  // Forget answers from players who were removed since.
  for (const id of [...room.answers.keys()]) if (!room.players.has(id)) room.answers.delete(id);
  if (room.sheet) for (const id of [...room.sheet.answers.keys()]) if (!room.players.has(id)) room.sheet.answers.delete(id);
  // Going back to an open question restarts its timer from the beginning.
  if (room.phase === 'question' && room.question) {
    const q = room.question;
    q.startedAt = Date.now();
    q.endsAt = q.seconds ? Date.now() + q.seconds * 1000 : null;
    if (q.seconds) room.timer = setTimeout(() => reveal(room), q.seconds * 1000 + 500);
  }
  broadcast(room);
}

function advance(room) {
  const round = room.phase === 'lobby' ? null : currentRound(room);
  if (room.phase === 'final') room.history = [];
  else if (room.phase !== 'question') saveHistory(room); // reveal() saves its own
  switch (room.phase) {
    case 'lobby':
      if (room.selectedRounds.length === 0) return;
      room.roundPos = 0;
      room.qIndex = 0;
      for (const p of room.players.values()) p.score = 0;
      room.phase = 'roundIntro';
      break;
    case 'roundIntro':
      room.qIndex = 0;
      room.roundLog = [];
      room.reviewing = false;
      if (round.sheet) return startSheet(room);
      return startQuestion(room);
    case 'sheet':
      return lockSheet(room);
    case 'question':
      return reveal(room);
    case 'locked':
      if (room.qIndex + 1 < round.questions.length) {
        room.qIndex += 1;
        return startQuestion(room);
      }
      room.reviewPos = 0;
      return showReview(room);
    case 'reveal':
      if (room.reviewing) {
        if (room.reviewPos + 1 < room.roundLog.length) {
          room.reviewPos += 1;
          return showReview(room);
        }
        room.reviewing = false;
        room.roundLog = [];
        room.phase = 'roundEnd';
        break;
      }
      if (room.qIndex + 1 < round.questions.length) {
        room.qIndex += 1;
        return startQuestion(room);
      }
      room.phase = 'roundEnd';
      break;
    case 'roundEnd':
      if (room.roundPos + 1 < room.selectedRounds.length) {
        room.roundPos += 1;
        room.qIndex = 0;
        room.phase = 'roundIntro';
      } else {
        room.phase = 'final';
      }
      break;
    case 'final':
      room.phase = 'lobby';
      room.question = null;
      for (const p of room.players.values()) p.score = 0;
      break;
  }
  broadcast(room);
}

// ------------------------------------------------------------
// Socket events
// ------------------------------------------------------------
io.on('connection', (socket) => {
  socket.emit('build', BUILD_ID);

  // ---- Host (TV) ----
  socket.on('host:create', (_, ack) => {
    const room = createRoom();
    room.hostSocketId = socket.id;
    socket.data = { role: 'host', code: room.code };
    ack && ack({ ok: true, code: room.code, hostKey: room.hostKey });
    broadcast(room);
  });

  socket.on('host:rejoin', ({ code, hostKey } = {}, ack) => {
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room || room.hostKey !== hostKey) return ack && ack({ ok: false });
    room.hostSocketId = socket.id;
    socket.data = { role: 'host', code: room.code };
    ack && ack({ ok: true, code: room.code });
    broadcast(room);
  });

  const hostRoom = () => {
    if (!socket.data || socket.data.role !== 'host') return null;
    const room = rooms.get(socket.data.code);
    return room && room.hostSocketId === socket.id ? room : null;
  };

  socket.on('host:setRounds', (indices) => {
    const room = hostRoom();
    if (!room || room.phase !== 'lobby' || !Array.isArray(indices)) return;
    room.selectedRounds = indices
      .map(Number)
      .filter((i) => Number.isInteger(i) && i >= 0 && i < ROUNDS.length)
      .filter((v, i, a) => a.indexOf(v) === i)
      .sort((a, b) => a - b);
    broadcast(room);
  });

  socket.on('host:setTimer', (seconds) => {
    const room = hostRoom();
    seconds = Number(seconds);
    if (!room || room.phase !== 'lobby' || !TIMER_CHOICES.includes(seconds)) return;
    room.questionSeconds = seconds;
    broadcast(room);
  });

  socket.on('host:next', () => {
    const room = hostRoom();
    if (room) advance(room);
  });

  socket.on('host:back', () => {
    const room = hostRoom();
    if (room) goBack(room);
  });

  // The host can overrule the automatic marking of a typed answer.
  socket.on('host:toggleMark', ({ playerId, part } = {}) => {
    const room = hostRoom();
    if (!room || room.phase !== 'reveal' || !room.question) return;
    const qp = room.question.parts[Number(part)];
    const player = room.players.get(playerId);
    if (!qp || qp.type !== 'text' || !player) return;
    let a = room.answers.get(playerId);
    if (!a) return;
    const worth = POINTS_PER_ANSWER;
    const pi = Number(part);
    a.right[pi] = !a.right[pi];
    const before = a.partPoints[pi];
    a.partPoints[pi] = a.right[pi] ? worth : 0;
    a.points += a.partPoints[pi] - before;
    player.score += a.partPoints[pi] - before;
    broadcast(room);
  });

  socket.on('host:kick', (playerId) => {
    const room = hostRoom();
    if (!room) return;
    const p = room.players.get(playerId);
    if (!p) return;
    if (p.socketId) io.to(p.socketId).emit('kicked');
    room.players.delete(playerId);
    room.answers.delete(playerId);
    broadcast(room);
  });

  socket.on('host:restart', () => {
    const room = hostRoom();
    if (!room) return;
    clearTimer(room);
    room.phase = 'final';
    advance(room); // final -> lobby with scores reset
  });

  // ---- Players (phones) ----
  socket.on('player:join', ({ code, name, playerId } = {}, ack) => {
    const room = rooms.get(String(code || '').trim().toUpperCase());
    if (!room) return ack && ack({ ok: false, error: "That room code doesn't exist. Check the TV screen." });

    let player = playerId && room.players.get(playerId);
    if (!player) {
      name = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 14);
      if (!name) return ack && ack({ ok: false, error: 'Please enter your name.' });
      if (room.players.size >= MAX_PLAYERS) return ack && ack({ ok: false, error: 'Sorry, this game is full.' });
      const taken = new Set([...room.players.values()].map((p) => p.name.toLowerCase()));
      let finalName = name;
      for (let n = 2; taken.has(finalName.toLowerCase()); n++) finalName = `${name} ${n}`;
      const used = new Set([...room.players.values()].map((p) => p.avatar));
      const avatar = AVATARS.find((a) => !used.has(a)) || AVATARS[room.players.size % AVATARS.length];
      player = { id: randomId(), name: finalName, avatar, score: 0, socketId: null, connected: false };
      room.players.set(player.id, player);
    }
    player.socketId = socket.id;
    player.connected = true;
    socket.data = { role: 'player', code: room.code, playerId: player.id };
    ack && ack({ ok: true, code: room.code, playerId: player.id });
    broadcast(room);
  });

  // Answer-sheet rounds: save (or change) one answer. Allowed until the host locks the sheet.
  socket.on('player:sheet', ({ index, text } = {}) => {
    if (!socket.data || socket.data.role !== 'player') return;
    const room = rooms.get(socket.data.code);
    if (!room || room.phase !== 'sheet' || !room.sheet) return;
    const pid = socket.data.playerId;
    const i = Number(index);
    if (!room.players.has(pid) || !Number.isInteger(i) || i < 0 || i >= room.sheet.questions.length) return;
    let list = room.sheet.answers.get(pid);
    if (!list) { list = room.sheet.questions.map(() => ''); room.sheet.answers.set(pid, list); }
    list[i] = String(text || '').slice(0, 60);
    broadcast(room);
  });

  socket.on('player:answer', (payload) => {
    if (!socket.data || socket.data.role !== 'player') return;
    const room = rooms.get(socket.data.code);
    if (!room || room.phase !== 'question') return;
    const pid = socket.data.playerId;
    if (!room.players.has(pid)) return;
    // Older clients send just a number (= part 0)
    const part = typeof payload === 'object' && payload ? Number(payload.part) : 0;
    const qp = room.question.parts[part];
    if (!qp) return;
    let choice;
    if (qp.type === 'text') {
      choice = String((payload && payload.text) || '').trim().slice(0, 60);
    } else {
      choice = typeof payload === 'object' && payload ? Number(payload.choice) : Number(payload);
      if (!Number.isInteger(choice) || choice < 0 || choice >= qp.options.length) return;
    }
    if (room.question.endsAt && Date.now() > room.question.endsAt + 500) return;
    let a = room.answers.get(pid);
    if (!a) {
      a = { choices: room.question.parts.map(() => null), at: room.question.parts.map(() => null), right: [], points: 0 };
      room.answers.set(pid, a);
    }
    if (a.choices[part] !== null) return; // answers are locked once chosen
    a.choices[part] = choice;
    a.at[part] = Date.now();
    // With a timer, move on as soon as everyone has answered. With no timer, the host decides.
    if (room.question.seconds && allAnswered(room)) {
      clearTimer(room);
      broadcast(room);
      room.timer = setTimeout(() => reveal(room), 1200);
    } else {
      broadcast(room);
    }
  });

  socket.on('disconnect', () => {
    if (!socket.data) return;
    const room = rooms.get(socket.data.code);
    if (!room) return;
    if (socket.data.role === 'host' && room.hostSocketId === socket.id) {
      room.hostSocketId = null;
    } else if (socket.data.role === 'player') {
      const p = room.players.get(socket.data.playerId);
      if (p && p.socketId === socket.id) {
        p.connected = false;
        p.socketId = null;
        broadcast(room);
      }
    }
  });
});

// Tidy up rooms nobody has used for 6 hours
setInterval(() => {
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (room.lastActive < cutoff) {
      clearTimer(room);
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

server.listen(PORT, () => {
  console.log('');
  console.log('  🎄 Christmas Quiz is running!');
  console.log('');
  console.log(`  TV / host screen:  http://localhost:${PORT}/host`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family === 'IPv4' && !ni.internal) console.log(`  Phones join at:    http://${ni.address}:${PORT}`);
    }
  }
  console.log('');
});

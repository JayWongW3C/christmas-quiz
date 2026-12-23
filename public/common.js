// Shared helpers for host and player screens

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function makeSnow(el, count) {
  const flakes = ['❄', '❅', '❆', '•'];
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.textContent = flakes[i % flakes.length];
    s.style.left = Math.random() * 100 + 'vw';
    s.style.fontSize = 8 + Math.random() * 18 + 'px';
    s.style.animationDuration = 8 + Math.random() * 14 + 's';
    s.style.animationDelay = -Math.random() * 20 + 's';
    s.style.opacity = 0.3 + Math.random() * 0.6;
    el.appendChild(s);
  }
}

// Work out time left using the server's clock, so a phone with the wrong time still counts down correctly.
function makeClock() {
  let offset = 0;
  return {
    sync(serverNow) { offset = serverNow - Date.now(); },
    now() { return Date.now() + offset; },
  };
}

// If the quiz is updated while a page is open, reload the page so it gets the new version.
function watchForUpdates(socket) {
  let loadedBuild = null;
  socket.on('build', (id) => {
    if (loadedBuild === null) loadedBuild = id;
    else if (id !== loadedBuild) location.reload();
  });
}

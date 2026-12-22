/* Mini-Spiel "Ball hochhalten": Schläger folgt Maus, Finger oder Pfeiltasten. Bestwert nur auf dem eigenen Gerät. */
(function () {
  'use strict';
  var W = 400, H = 520, RY = 440, R = 11, KEY = 'gsc09-ballhochhalten';
  var LEVELS = [[50, 'Landesliga'], [35, 'Bezirksklasse'], [20, 'Kreisliga'], [10, 'Kreisklasse']];
  var level = function (n) { return (LEVELS.filter(function (l) { return n >= l[0]; })[0] || [0, ''])[1]; };
  function best(v) {
    try { if (v != null) localStorage.setItem(KEY, v); return +localStorage.getItem(KEY) || 0; } catch (e) { return v || 0; }
  }
  function showBest() {
    var b = best(), el = document.querySelector('#spiel .game-best');
    if (el) { el.hidden = !b; el.textContent = 'Dein Bestwert: ' + b; }
  }

  function open() {
    var dlg = document.getElementById('info-dialog'), root = document.getElementById('dialog-content');
    root.innerHTML = '<div class="game"><h2 id="dialog-title">Ball hochhalten</h2><div class="game-stage"><canvas aria-label="Spielfeld: Bewege den Schläger unter den Ball"></canvas>' +
      '<div class="game-over"><p class="game-text">Schläger mit Finger, Maus oder Pfeiltasten unter den Ball bewegen. Er wird immer schneller.</p><button type="button" class="button yellow game-start">Los geht’s</button><a class="game-trial" href="#probetraining" hidden>Lieber an einer echten Platte? Zum Probetraining</a></div></div>' +
      '<p class="sr-only" aria-live="polite"></p></div>';
    var cv = root.querySelector('canvas'), x = cv.getContext('2d'), stage = root.querySelector('.game-stage'), panel = root.querySelector('.game-over'), text = root.querySelector('.game-text'),
      start = root.querySelector('.game-start'), trial = root.querySelector('.game-trial'), live = root.querySelector('[aria-live]');
    var dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; x.scale(dpr, dpr);
    var ball, px = W / 2, hits = 0, playing = false, raf = 0, last = 0, keys = {}, bump = 0, flash = 0, trail = [], record = best();
    var half = function () { return Math.max(32, 50 - hits * .35); };

    function racket() {
      var h = half();
      x.save(); x.translate(px, RY + bump * 7);
      x.fillStyle = '#b98a54'; x.beginPath(); x.roundRect(-7, 6, 14, 58, 5); x.fill();                  // Griff
      x.fillStyle = '#c9402f'; x.beginPath(); x.ellipse(0, 0, h, 13, 0, 0, 7); x.fill();                 // Belag, schräg von oben
      x.lineWidth = 3; x.strokeStyle = '#8f2a1d'; x.beginPath(); x.ellipse(0, 1.5, h, 13, 0, 0, Math.PI); x.stroke();
      x.restore();
    }
    function draw() {
      x.fillStyle = '#123e30'; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 3;                                            // Plattenlinien
      x.beginPath(); x.moveTo(-10, 505); x.lineTo(90, 330); x.lineTo(310, 330); x.lineTo(410, 505); x.moveTo(200, 330); x.lineTo(200, 520); x.stroke();
      x.fillStyle = flash > 0 ? '#f2d549' : 'rgba(247,247,239,.9)'; x.textAlign = 'center';
      x.font = 'bold ' + (110 + flash * 24) + 'px Anton, "Arial Narrow", sans-serif'; x.fillText(hits, W / 2, 175);
      var l = level(hits);
      x.font = '700 16px Interphases, Arial, sans-serif'; x.fillStyle = '#c2d3c2'; x.fillText(l ? 'Niveau: ' + l : record ? 'Bestwert ' + record : '', W / 2, 212);
      if (ball) {
        trail.forEach(function (t, i) { x.globalAlpha = (i + 1) / trail.length * .22; x.fillStyle = '#f2d549'; x.beginPath(); x.ellipse(t[0], t[1], R * .8, R * .8, 0, 0, 7); x.fill(); });
        x.globalAlpha = .3; x.fillStyle = '#08271f'; x.beginPath(); x.ellipse(ball.x, 500, 6 + 14 * Math.max(0, ball.y) / H, 4, 0, 0, 7); x.fill(); x.globalAlpha = 1;
      }
      racket();
      if (ball) {
        var g = x.createRadialGradient(ball.x - 4, ball.y - 4, 1, ball.x, ball.y, R); g.addColorStop(0, '#fff'); g.addColorStop(1, '#f2d549');
        x.fillStyle = g; x.beginPath(); x.arc(ball.x, ball.y, R, 0, 7); x.fill();
      }
    }
    function step(dt) {
      if (keys.ArrowLeft) px -= 520 * dt; if (keys.ArrowRight) px += 520 * dt;
      px = Math.max(half(), Math.min(W - half(), px));
      bump = Math.max(0, bump - dt * 7); flash = Math.max(0, flash - dt * 4);
      var s = dt * (1 + Math.min(hits, 60) * .018), was = ball.y;
      ball.vy += 900 * s; ball.x += ball.vx * s; ball.y += ball.vy * s;
      if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); } if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); }
      var line = RY - 10 - R;
      if (ball.vy > 0 && was <= line + 4 && ball.y >= line && Math.abs(ball.x - px) <= half() + R * .6) {
        hits++; bump = 1; if (level(hits) !== level(hits - 1)) { flash = 1; live.textContent = level(hits); }
        ball.y = line; ball.vy = -(620 + Math.random() * 130);
        ball.vx = Math.max(-270, Math.min(270, ball.vx * .25 + (ball.x - px) / half() * 210 + (Math.random() - .5) * 90));
      }
      if (ball.y > H + 30) over();
    }
    function frame(now) {
      if (!playing) return;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      trail.push([ball.x, ball.y]); if (trail.length > 7) trail.shift();
      for (var i = 0; i < 4 && playing; i++) step(dt / 4);
      draw(); if (playing) raf = requestAnimationFrame(frame);
    }
    function go() {
      hits = 0; trail = []; flash = 0; ball = { x: W / 2, y: 60, vx: (Math.random() - .5) * 60, vy: 0 };
      panel.hidden = true; playing = true; last = performance.now(); raf = requestAnimationFrame(frame);
    }
    function over() {
      playing = false; ball = null;
      var isNew = hits > record, l = level(hits); if (isNew) { record = hits; best(hits); showBest(); }
      text.innerHTML = '<b>' + hits + (hits === 1 ? ' Ballkontakt' : ' Ballkontakte') + '</b>' + (isNew ? 'Neuer Bestwert! ' : record ? 'Bestwert: ' + record + '. ' : '') + (l ? 'Das reicht für die ' + l + '.' : 'Ab 10 bist du in der Kreisklasse.');
      live.textContent = text.textContent; start.textContent = 'Noch mal'; trial.hidden = false; panel.hidden = false;
      setTimeout(function () { if (!playing && dlg.open) start.focus({ preventScroll: true }); }, 350);
    }
    function move(e) { var r = cv.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * W; if (!playing) draw(); }
    function key(e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys[e.key] = e.type === 'keydown'; e.preventDefault(); } }
    function hide() { if (document.hidden) { cancelAnimationFrame(raf); } else if (playing) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    dlg.addEventListener('pointermove', move); stage.addEventListener('pointerdown', move);
    start.addEventListener('click', go);
    trial.addEventListener('click', function () { dlg.close(); });
    document.addEventListener('keydown', key); document.addEventListener('keyup', key); document.addEventListener('visibilitychange', hide);
    dlg.addEventListener('close', function () {
      playing = false; cancelAnimationFrame(raf); dlg.removeEventListener('pointermove', move);
      if (root.querySelector('.game')) root.textContent = '';
      document.removeEventListener('keydown', key); document.removeEventListener('keyup', key); document.removeEventListener('visibilitychange', hide);
    }, { once: true });
    (document.fonts ? document.fonts.load('100px Anton') : Promise.resolve()).then(draw, draw);
    draw(); if (!dlg.open) dlg.showModal(); start.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-game]')) open(); });
  document.addEventListener('DOMContentLoaded', showBest);
})();

/* Ergebnisbild für Instagram: wird im Browser gezeichnet, Fotos verlassen das Gerät nicht. Daten: GSC_STATS.cards */
(function () {
  'use strict';
  var S = window.GSC_STATS;
  if (!S || !S.cards) return;
  var TEAM = { I: '1. Mannschaft', II: '2. Mannschaft', III: '3. Mannschaft', IV: '4. Mannschaft', V: '5. Mannschaft', U19: 'Nachwuchs U19' };
  var DISPLAY = 'Anton, "Arial Narrow", sans-serif', BODY = 'Interphases, Arial, sans-serif', W = 1080, M = 80;
  var LOOK = { // Grund, Text, Ergebnis, Nebentext, Punkt gewonnen
    S: ['#f2d549', '#123e30', '#123e30', '#123e30', '#123e30'],
    U: ['#236b4d', '#ffffff', '#f2d549', '#e2ece2', '#f2d549'],
    N: ['#123e30', '#f7f7ef', '#f2d549', '#c2d3c2', '#f2d549'],
    photo: ['#102e25', '#ffffff', '#f2d549', '#e6ede4', '#f2d549']
  };
  var logo;

  function surname(n) { return n.split(' ').slice(1).join(' '); }
  // Bei gleichen Nachnamen im Verein (Kammin, Lau) mit Anfangsbuchstaben
  function shortName(n) {
    var twin = S.players.some(function (p) { return p.name !== n && surname(p.name) === surname(n); });
    return (twin ? n.charAt(0) + '. ' : '') + surname(n);
  }
  function load() {
    var img = new Image(); img.src = 'assets/logo.webp';
    return Promise.all([img.decode().then(function () { logo = img; }, function () {}), document.fonts.load('100px Anton'), document.fonts.load('30px Interphases'), document.fonts.load('700 30px Interphases')]);
  }
  function draw(id, story, photo) {
    var c = S.cards[id], res = S.results[id], L = LOOK[photo ? 'photo' : res], H = story ? 1920 : 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    function font(size, disp, bold) { x.font = (bold ? '700 ' : '') + size + 'px ' + (disp ? DISPLAY : BODY); }
    // Schrift so groß wie möglich, höchstens "size"
    function fit(text, size, max, disp, bold) { font(size, disp, bold); var w = x.measureText(text).width; if (w > max) font(Math.floor(size * max / w), disp, bold); }
    function text(t, px, py, color, align) { x.fillStyle = color; x.textAlign = align || 'left'; x.fillText(t, px, py); }
    x.fillStyle = L[0]; x.fillRect(0, 0, W, H);
    if (photo) {
      var k = Math.max(W / photo.width, H / photo.height), pw = photo.width * k, ph = photo.height * k;
      x.drawImage(photo, (W - pw) / 2, (H - ph) / 2, pw, ph);
      var g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(12,38,30,.78)'); g.addColorStop(.22, 'rgba(12,38,30,.28)'); g.addColorStop(.45, 'rgba(12,38,30,.62)'); g.addColorStop(1, 'rgba(12,38,30,.95)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else { // Tischlinien im Hintergrund
      x.save(); x.globalAlpha = .13; x.strokeStyle = L[1]; x.lineWidth = 9; x.lineJoin = 'round';
      var t = [[250, H * .16], [1420, H * .47], [560, H * .98], [-520, H * .53]], mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      x.beginPath(); t.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.stroke();
      [[mid(t[0], t[3]), mid(t[1], t[2]), 5], [mid(t[0], t[1]), mid(t[3], t[2]), 14]].forEach(function (l) { x.lineWidth = l[2]; x.beginPath(); x.moveTo(l[0][0], l[0][1]); x.lineTo(l[1][0], l[1][1]); x.stroke(); });
      x.restore();
    }
    // Story: oben und unten Platz für die Instagram-Bedienelemente
    var top = story ? 250 : M, bottom = H - (story ? 300 : M);
    if (logo) x.drawImage(logo, M, top, 118, 118);
    font(44, false, true); text('GSC 09', M + 142, top + 54, L[1]);
    font(27, false, false); text('Tischtennis', M + 142, top + 94, L[3]);
    font(30, false, true); text(c.d.split('-').reverse().join('.'), W - M, top + 54, L[1], 'right');
    font(27, false, false); text(TEAM[c.t], W - M, top + 94, L[3], 'right');

    var flow = S.flows[id], y = story ? 600 : 345;
    fit(c.league, 30, W - 2 * M, false, false); text(c.league, M, y, L[3]);
    fit(c.home, 78, W - 2 * M, true); text(c.home, M, y + 98, L[1]);
    fit(c.score, 400, W - 2 * M, true); text(c.score, M - 8, y + 482, L[2]);
    fit(c.away, 78, W - 2 * M, true); text(c.away, M, y + 598, L[1]);

    // Fußzeile und Einzelsiege von unten nach oben
    font(28, false, true); text('www.gsc09tischtennis.de', M, bottom, L[1]);
    var list = (c.top || []), yb = bottom - 78;
    if (list.length) {
      var col = (W - 2 * M) / list.length;
      list.forEach(function (p, i) {
        var px = M + i * col, last = shortName(p[0]);
        font(64, true); text(String(p[1]), px, yb, L[2]);
        var nx = px + x.measureText(String(p[1])).width + 16, room = col - (nx - px) - 14;
        fit(last, 27, room, false, true); text(last, nx, yb - 32, L[1]);
        font(23, false, false); text(p[1] === 1 ? 'Einzelsieg' : 'Einzelsiege', nx, yb - 2, L[3]);
      });
      yb -= 92;
    }
    if (flow) { // Spielverlauf
      var v = 0, pts = [0].concat(flow.split('').map(function (f) { return v += f === '1' ? 1 : -1; }));
      var hi = Math.max.apply(null, pts), lo = Math.min.apply(null, pts), y0 = y + 650, h = Math.min(story ? 260 : 170, yb - y0), u = h / Math.max(4, hi - lo), used = u * (hi - lo);
      var base = y0 + (h - used) / 2 + hi * u, step = (W - 2 * M - 24) / (pts.length - 1), X = function (i) { return M + 12 + i * step; }, Y = function (n) { return base - n * u; };
      x.save(); x.strokeStyle = L[1]; x.globalAlpha = .45; x.lineWidth = 3; x.setLineDash([8, 10]); x.beginPath(); x.moveTo(M, base); x.lineTo(W - M, base); x.stroke(); x.restore();
      x.strokeStyle = L[1]; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); pts.forEach(function (n, i) { x[i ? 'lineTo' : 'moveTo'](X(i), Y(n)); }); x.stroke();
      pts.slice(1).forEach(function (n, i) { x.beginPath(); x.arc(X(i + 1), Y(n), 12, 0, 7); x.fillStyle = flow[i] === '1' ? L[4] : photo ? '#102e25' : L[0]; x.fill(); x.lineWidth = 4; x.strokeStyle = L[1]; x.stroke(); });
    }
    return cv;
  }

  function open(id) {
    var c = S.cards[id]; if (!c) return;
    var dlg = document.getElementById('info-dialog'), root = document.getElementById('dialog-content'), story = false, photo = null, blob = null, url = '', run = 0;
    root.innerHTML = '<h2 id="dialog-title">Ergebnis teilen</h2><div class="share-grid"><img class="share-preview" alt="Ergebnisbild wird erstellt"><div class="share-side">' +
      '<h3>Format</h3><div class="share-pick" role="group" aria-label="Format"><button type="button" aria-pressed="true">Beitrag</button><button type="button" aria-pressed="false">Story</button></div>' +
      '<label class="share-photo"><span>Eigenes Foto als Hintergrund</span><input type="file" accept="image/*"></label><button type="button" class="share-clear" hidden>Foto entfernen</button>' +
      '<button type="button" class="button forest share-save">Bild speichern</button><p class="source-note">Am Handy geht auch: Bild gedrückt halten und sichern. Fotos bleiben auf deinem Gerät. Bitte nur Fotos verwenden, mit denen alle Abgebildeten einverstanden sind.</p></div></div>';
    var img = root.querySelector('.share-preview'), save = root.querySelector('.share-save'), clear = root.querySelector('.share-clear'), note = root.querySelector('.share-photo span'), input = root.querySelector('input');
    var name = 'GSC09_' + c.d + '_' + TEAM[c.t].replace(/[^A-Za-z0-9]+/g, '-');
    var file = function () { return new File([blob], name + (story ? '_Story' : '') + '.png', { type: 'image/png' }); };
    var touch = matchMedia('(pointer: coarse)').matches;
    function render() {
      var me = ++run; save.disabled = true;
      load().then(function () {
        draw(id, story, photo).toBlob(function (b) {
          if (me !== run || !b) return;
          blob = b; URL.revokeObjectURL(url); url = URL.createObjectURL(b);
          img.src = url; img.classList.toggle('is-story', story); save.disabled = false;
          img.alt = 'Ergebnisbild: ' + c.home + ' gegen ' + c.away + ' ' + c.score;
          if (touch && navigator.canShare && navigator.canShare({ files: [file()] })) save.textContent = 'Bild teilen';
        }, 'image/png');
      });
    }
    var picks = root.querySelectorAll('.share-pick button');
    [].forEach.call(picks, function (b, i) { b.addEventListener('click', function () { story = i === 1; [].forEach.call(picks, function (p) { p.setAttribute('aria-pressed', String(p === b)); }); render(); }); });
    input.addEventListener('change', function () {
      var f = input.files[0]; if (!f) return;
      var im = new Image(), src = URL.createObjectURL(f); im.src = src;
      im.decode().then(function () { photo = im; clear.hidden = false; note.textContent = 'Anderes Foto wählen'; render(); }, function () { note.textContent = 'Dieses Foto lässt sich nicht öffnen. Bitte JPG oder PNG wählen.'; });
    });
    clear.addEventListener('click', function () { photo = null; input.value = ''; clear.hidden = true; note.textContent = 'Eigenes Foto als Hintergrund'; render(); });
    save.addEventListener('click', function () {
      var f = file();
      if (touch && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = url; a.download = f.name; a.click();
    });
    render();
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-share]');
    if (b) open(b.dataset.share);
  });
})();

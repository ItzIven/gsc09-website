/* Statistik-Zentrale, Spielerprofile, Mannschaftsfenster und Spielverlauf.
   Daten: clicktt/stats.js (täglich automatisch aus den Spielberichten berechnet). Nichts von Hand zu pflegen. */
(function () {
  'use strict';
  var S = window.GSC_STATS, D = window.GSC_DATA;
  if (!S) return;
  var TEAM = { I: '1. Mannschaft', II: '2. Mannschaft', III: '3. Mannschaft', IV: '4. Mannschaft', V: '5. Mannschaft', U19: 'Nachwuchs U19' };
  var RES = { S: 'Sieg', U: 'Remis', N: 'Niederlage' };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { return Number(n).toLocaleString('de-DE'); };
  var day = function (d) { return d.slice(8) + '.' + d.slice(5, 7) + '.'; };
  var wins = function (f) { return f.split('1').length - 1; };
  var player = function (n) { return S.players.filter(function (p) { return p.name === n; })[0]; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Porträts: assets/spieler/liste.js, ohne Bild bleibt alles wie bisher
  var P = window.GSC_PORTRAITS || {};
  function portrait(n) { return P[n] ? '<img class="portrait" src="assets/spieler/' + P[n] + '.webp" alt="" loading="lazy" decoding="async">' : ''; }
  function head(n) { return '<span class="head" aria-hidden="true">' + (P[n] ? '<img src="assets/spieler/' + P[n] + '-kopf.webp" alt="" width="44" height="44" loading="lazy" decoding="async">' : esc(n.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2))) + '</span>'; }

  // Bälle: gefüllt = gewonnen, leer = verloren (älteste links, neueste rechts)
  function balls(form) {
    return '<span class="balls" role="img" aria-label="Letzte ' + form.length + ' Einzel: ' + wins(form) + ' gewonnen">' +
      form.split('').map(function (c, i) { return '<i class="' + (c === '1' ? 'w' : 'l') + '" style="--i:' + i + '"></i>'; }).join('') + '</span>';
  }
  function teamForm(id, n) {
    return '<span class="wdl">' + (S.teams[id] || []).slice(-(n || 5)).map(function (g) {
      return '<i class="' + g.r + '" title="' + esc(day(g.d) + ' ' + (g.home ? 'gegen ' : 'bei ') + g.opp + ' ' + g.score) + '"><span class="sr-only">' + RES[g.r] + '</span><span aria-hidden="true">' + g.r + '</span></i>';
    }).join('') + '</span>';
  }

  /* ---------- Vorschau: beide Teams mit Tabellenplatz und Form ---------- */
  var tidy = function (n) { return String(n || '').replace(/\s+/g, ' ').trim(); };
  function today() { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()); }
  function upcoming(id) {
    return D.fixtures.filter(function (f) {
      return !f.score && f.date && f.date >= today() && !/entfällt|zurückgezogen|unbestimmten/i.test(f.note || '') && (id ? f.teams.indexOf(id) >= 0 : f.home);
    }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
  }
  function duel(f) {
    var t = S.tables && S.tables[f.teams[0]]; if (!t) return '';
    var names = [tidy(f.homeName), tidy(f.awayName)];
    var rows = names.map(function (n) { return t.rows.filter(function (r) { return r.name === n; })[0]; });
    if (!rows[0] || !rows[1] || !rows[0].rank || !rows[1].rank) return '';
    var side = function (r, i) {
      return '<div><strong>' + esc(names[i]).replace(/\//g, '/<wbr>').replace(/ (?=[IV]+$)/, '&nbsp;') + '</strong><b>Platz ' + r.rank + '</b><span>' + esc(r.points) + ' Punkte</span>' + (r.form ? '<span class="wdl" role="img" aria-label="Letzte Spiele: ' + r.form.split('').map(function (c) { return RES[c]; }).join(', ') + '">' +
        r.form.split('').map(function (c) { return '<i class="' + c + '">' + c + '</i>'; }).join('') + '</span>' : '') + '</div>';
    };
    var first = D.fixtures.filter(function (g) { return g.score && g.leagueCode === f.leagueCode && tidy(g.homeName) === names[1] && tidy(g.awayName) === names[0]; })[0];
    return '<div class="duel">' + side(rows[0], 0) + side(rows[1], 1) + (first ? '<p>Hinspiel: ' + esc(names[1]) + ' – ' + esc(names[0]) + ' <b>' + esc(first.score) + '</b></p>' : '') + '</div>';
  }
  function homeDuel() {
    var card = $('#heimspiel .next-match__card'), f = upcoming()[0];
    // Nur ergänzen, wenn oben wirklich dieses Spiel angekündigt ist
    if (!card || !f || tidy($('[data-nm="teams"]', card).textContent) !== tidy(f.homeName) + ' vs. ' + tidy(f.awayName)) return;
    $('[data-nm="teams"]', card).childNodes.forEach(function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/ (?=[IV]+$)/, '\u00a0'); }); // "SC II" nicht trennen
    card.insertAdjacentHTML('beforeend', duel(f));
  }

  /* ---------- Kalender-Abo ---------- */
  var ICS = { all: 'alle', I: '1-mannschaft', II: '2-mannschaft', III: '3-mannschaft', IV: '4-mannschaft', V: '5-mannschaft', U19: 'nachwuchs-u19' };
  function calendar(id) {
    show('<p class="eyebrow">SPIELTERMINE</p><h2 id="dialog-title">Kalender abonnieren</h2><p>Die Punktspiele stehen in deinem Kalender. Verlegungen und Ergebnisse kommen automatisch nach.</p>' +
      '<label class="cal-team" for="cal-team">Mannschaft<select id="cal-team"><option value="all">Alle Mannschaften</option>' + Object.keys(TEAM).map(function (t) { return '<option value="' + t + '"' + (t === id ? ' selected' : '') + '>' + TEAM[t] + '</option>'; }).join('') + '</select></label>' +
      '<div class="cal-links"><a class="button forest" data-cal="apple">iPhone, iPad und Mac</a><a class="button forest" data-cal="google" target="_blank" rel="noopener noreferrer">Google Kalender</a></div>' +
      '<label class="cal-team" for="cal-url">Adresse für Outlook und andere Kalender<span class="cal-copy"><input id="cal-url" readonly><button type="button">Kopieren</button></span></label>' +
      '<p class="source-note">Wie oft der Kalender nachlädt, bestimmt die App. Bei Google kann es einen Tag oder länger dauern. Kurzfristige Verlegungen stehen immer zuerst bei click-TT.</p>');
    var sel = $('#cal-team'), url = $('#cal-url'), copy = $('.cal-copy button');
    function set() {
      var path = 'www.gsc09tischtennis.de/clicktt/kalender/' + ICS[sel.value] + '.ics';
      $('[data-cal="apple"]').href = 'webcal://' + path;
      $('[data-cal="google"]').href = 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent('webcal://' + path);
      url.value = 'https://' + path; copy.textContent = 'Kopieren';
    }
    sel.addEventListener('change', set); set();
    copy.addEventListener('click', function () {
      url.select();
      var ok = function () { copy.textContent = 'Kopiert'; };
      if (navigator.clipboard) navigator.clipboard.writeText(url.value).then(ok, function () { if (document.execCommand('copy')) ok(); });
      else if (document.execCommand('copy')) ok();
    });
  }

  /* ---------- Bereich #statistik ---------- */
  function formBoard(root) {
    var hot = S.players.filter(function (p) { return p.hot; }).sort(function (a, b) {
      return wins(b.form) / b.form.length - wins(a.form) / a.form.length || b.formSets - a.formSets;
    }).slice(0, 5);
    if (!hot.length) { root.hidden = true; return; }
    var top = hot[0];
    root.innerHTML =
      '<button class="form-lead" data-player="' + esc(top.name) + '"><span class="form-lead__score"><b data-count="' + wins(top.form) + '">' + wins(top.form) + '</b><span>von ' + top.form.length + '<br>Einzeln gewonnen</span></span>' +
      '<span class="form-lead__name">' + esc(top.name) + '</span><span class="form-lead__team">' + TEAM[top.teams[0]] + '</span>' + balls(top.form) + portrait(top.name) + '</button>' +
      '<ol class="form-list" start="2">' + hot.slice(1).map(function (p, i) {
        return '<li><button data-player="' + esc(p.name) + '"><span class="pos">' + (i + 2) + '</span>' + head(p.name) + '<span class="who"><strong>' + esc(p.name) + '</strong><small>' + TEAM[p.teams[0]] + '</small></span>' + balls(p.form) + '<span class="val">' + wins(p.form) + '<small>/' + p.form.length + '</small></span></button></li>';
      }).join('') + '</ol>';
  }
  function bar(w, l, max) {
    return '<span class="wlbar" aria-hidden="true"><i class="w" style="--v:' + w / max + '"></i><i class="l" style="--v:' + l / max + '"></i></span>';
  }
  var singlesTeam = 'all', singlesAll = false;
  function singles() {
    var list = S.players.map(function (p) {
      var r = singlesTeam === 'all' ? [p.w, p.l] : p.byTeam[singlesTeam];
      return r && { p: p, w: r[0], l: r[1] };
    }).filter(Boolean).sort(function (a, b) { return b.w - a.w || a.l - b.l; });
    var max = Math.max.apply(null, list.map(function (x) { return x.w + x.l; }));
    var shown = singlesAll ? list : list.slice(0, 8);
    $('#singles-list').innerHTML = shown.map(function (x, i) {
      return '<li><button data-player="' + esc(x.p.name) + '"><span class="pos">' + (i + 1) + '</span>' + head(x.p.name) + '<span class="who"><strong>' + esc(x.p.name) + '</strong>' + bar(x.w, x.l, max) + '</span><span class="val">' + x.w + ':' + x.l + '</span></button></li>';
    }).join('');
    var more = $('#singles-more');
    more.hidden = list.length <= 8;
    more.textContent = singlesAll ? 'Weniger anzeigen' : 'Alle ' + list.length + ' anzeigen';
  }
  function doubles() {
    var max = Math.max.apply(null, S.doubles.map(function (d) { return d.w + d.l; }));
    $('#doubles-list').innerHTML = S.doubles.slice(0, 6).map(function (d, i) {
      return '<li><div><span class="pos">' + (i + 1) + '</span><span class="heads">' + d.names.map(head).join('') + '</span><span class="who"><strong>' + d.names.map(esc).join(' <span class="amp">&amp;</span> ') + '</strong>' + bar(d.w, d.l, max) + '</span><span class="val">' + d.w + ':' + d.l + '</span></div></li>';
    }).join('');
  }
  function records() {
    var r = S.records, out = [], names = function (n) { return n.length > 3 ? n.length + ' Spieler' : n.join(' und '); };
    if (r.streak) out.push([r.streak.value, 'Einzelsiege in Folge', names(r.streak.names)]);
    if (r.five) out.push([r.five.value, 'Siege im fünften Satz', names(r.five.names)]);
    if (r.back) out.push([r.back.value, 'Mal ein 0:2 noch gedreht', names(r.back.names)]);
    if (r.set) out.push([r.set.set, 'Längster Satz der Saison', r.set.names.join(' und ')]);
    if (r.match) out.push([Math.floor(r.match.min / 60) + ':' + ('0' + r.match.min % 60).slice(-2) + ' h', 'Längstes Punktspiel', r.match.home + ' – ' + r.match.away + ' ' + r.match.score]);
    $('#records').innerHTML = out.map(function (x) { return '<div><dt>' + esc(x[1]) + '</dt><dd><b>' + esc(x[0]) + '</b><span>' + esc(x[2]) + '</span></dd></div>'; }).join('');
    var t = S.totals;
    $('#totals').innerHTML = [[t.matches, 'Punktspiele'], [t.singles, 'Einzel'], [t.sets, 'Sätze'], [t.balls, 'gespielte Punkte']].map(function (x) {
      return '<li><b data-count="' + x[0] + '">' + num(x[0]) + '</b> ' + x[1] + '</li>';
    }).join('');
  }
  function board() {
    var sec = $('#statistik');
    if (!sec) return;
    formBoard($('#form-board')); singles(); doubles(); records();
    $('#stats-date').textContent = S.latest.split('-').reverse().join('.');
    $$('[data-singles]', sec).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-singles]', sec).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        singlesTeam = b.dataset.singles; singlesAll = false; singles();
      });
    });
    $('#singles-more').addEventListener('click', function () { singlesAll = !singlesAll; singles(); });
    sec.hidden = false;
  }

  /* ---------- Spielerprofil ---------- */
  function curve(games) { // Siege minus Niederlagen über die Saison
    var y = 0, pts = [0].concat(games.map(function (g) { return y += g.w ? 1 : -1; }));
    var hi = Math.max.apply(null, pts), lo = Math.min.apply(null, pts), W = 520, H = 120, span = Math.max(4, hi - lo);
    var X = function (i) { return (i / (pts.length - 1) * (W - 16) + 8).toFixed(1); }, Y = function (v) { return (10 + (hi - v) / span * (H - 20)).toFixed(1); };
    return '<svg class="curve" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf: Siege minus Niederlagen, aktuell ' + (y > 0 ? '+' : '') + y + '"><line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/><polyline pathLength="1" points="' +
      pts.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ') + '"/><circle r="7" cx="' + X(pts.length - 1) + '" cy="' + Y(y) + '"/></svg>';
  }
  function show(html) {
    var dlg = $('#info-dialog');
    $('#dialog-content').innerHTML = html;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  function profile(name) {
    var p = player(name); if (!p) return;
    var n = p.w + p.l, stat = function (v, l) { return '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>'; };
    show('<p class="eyebrow">' + p.teams.map(function (t) { return TEAM[t]; }).join(' · ') + '</p><h2 id="dialog-title">' + esc(p.name) + '</h2>' +
      '<div class="profile-top' + (P[p.name] ? ' has-portrait' : '') + '"><b>' + p.w + ':' + p.l + '</b><span>Einzel in der Saison ' + esc(D.season) + '<br>' + Math.round(p.w / n * 100) + ' % gewonnen</span>' + portrait(p.name) + '</div>' +
      '<h3 class="roster-heading">Form · letzte ' + p.form.length + ' Einzel</h3>' + balls(p.form) +
      (n > 3 ? '<h3 class="roster-heading">Saisonverlauf · Siege minus Niederlagen</h3>' + curve(p.games) : '') +
      '<dl class="profile-stats">' + stat(p.sw + ':' + p.sl, 'Sätze') + stat(p.fw + ':' + p.fl, 'Fünfsatzspiele') + stat(p.best, 'Beste Siegesserie') + stat(p.back, '0:2 gedreht') + '</dl>' +
      (p.partners.length ? '<h3 class="roster-heading">Im Doppel</h3><ul class="plain-list">' + p.partners.map(function (x) { return '<li><span>mit ' + esc(x.with) + '</span><b>' + x.w + ':' + x.l + '</b></li>'; }).join('') + '</ul>' : '') +
      '<h3 class="roster-heading">Letzte Einzel</h3><ul class="plain-list">' + p.games.slice(-8).reverse().map(function (g) {
        return '<li><span><time datetime="' + g.d + '">' + day(g.d) + '</time> ' + esc(g.opp) + '</span><b class="' + (g.w ? 'is-w' : 'is-l') + '">' + g.s + '</b></li>';
      }).join('') + '</ul><p class="source-note">Erwachsenen-Spielbetrieb laut click-TT, ohne kampflose Spiele. Ergebnisse in Sätzen.</p>');
  }

  /* ---------- Mannschaftsfenster: Tabelle, Spieler, Ergebnisse, Aufstellung ---------- */
  function table(id) {
    var t = S.tables && S.tables[id];
    if (!t) return '';
    return '<div class="table-scroll" tabindex="0" role="region" aria-label="Tabelle"><table class="league"><thead><tr><th>Pl.</th><th>Mannschaft</th><th><abbr title="Spiele">Sp.</abbr></th><th><abbr title="Siege, Unentschieden, Niederlagen">S-U-N</abbr></th><th>+/−</th><th>Pkt.</th></tr></thead><tbody>' +
      t.rows.map(function (r) {
        if (r.withdrawn) return '<tr class="out"><td>–</td><td colspan="5">' + esc(r.name) + ' (zurückgezogen)</td></tr>';
        return '<tr class="' + (r.name === t.own ? 'own ' : '') + (r.mark ? r.mark.toLowerCase() : '') + '"><td>' + r.rank + (r.mark ? '<span class="sr-only"> (' + r.mark + ')</span>' : '') + '</td><td>' + esc(r.name) + '</td><td>' + r.played + '</td><td>' + r.s + '-' + r.u + '-' + r.n + '</td><td>' + esc(r.diff) + '</td><td>' + esc(r.points) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (t.rows.some(function (r) { return r.mark; }) ? '<p class="league-key"><span class="aufsteiger">Aufstieg</span><span class="relegation">Relegation</span><span class="absteiger">Abstieg</span></p>' : '');
  }
  // Knopf für das Ergebnisbild (share.js)
  function shareBtn(id) { return S.cards[id] ? '<button type="button" class="share-open" data-share="' + id + '">Bild<span class="sr-only"> zum Teilen erstellen</span></button>' : ''; }
  window.GSC_TEAM_EXTRAS = function (id) {
    var root = $('#dialog-content'), roster = $('.roster-list', root), heading = $('.roster-heading', root), anchor = $('.team-dialog-links', root);
    if (!roster) return;
    var stats = $('.team-dialog-stats', root);
    if (PHOTO[id] && stats) {
      var im = document.createElement('img'), at = photoAttrs(id); im.className = 'team-dialog-photo'; im.sizes = '560px';
      Object.keys(at).forEach(function (k) { im.setAttribute(k, at[k]); });
      root.insertBefore(im, stats);
    }
    if (S.teams[id] && stats) stats.insertAdjacentHTML('beforeend', teamForm(id));
    var ps = S.players.filter(function (p) { return p.byTeam[id]; }).sort(function (a, b) { return b.byTeam[id][0] - a.byTeam[id][0] || a.byTeam[id][1] - b.byTeam[id][1]; });
    var tabs = [['Tabelle', table(id)],
      ['Spieler', ps.length ? '<ul class="plain-list">' + ps.map(function (p) { return '<li><button data-player="' + esc(p.name) + '">' + head(p.name) + '<span>' + esc(p.name) + '</span></button><b>' + p.byTeam[id].join(':') + '</b></li>'; }).join('') + '</ul><p class="source-note">Einzelbilanz in dieser Mannschaft. Name antippen für das Profil.</p>' : ''],
      ['Spiele', nextGame(id) + ((S.teams[id] || []).length ? '<h3 class="roster-heading">Ergebnisse</h3><ul class="plain-list">' + S.teams[id].slice().reverse().map(function (g) { return '<li><span><time datetime="' + g.d + '">' + day(g.d) + '</time> ' + (g.home ? 'gegen ' : 'bei ') + esc(g.opp) + '</span><span class="wdl">' + shareBtn(g.m) + '<b>' + esc(g.score) + '</b><i class="' + g.r + '"><span class="sr-only">' + RES[g.r] + '</span><span aria-hidden="true">' + g.r + '</span></i></span></li>'; }).join('') + '</ul><p class="source-note">Ergebnisse in der Form Heim:Gast.</p>' : '')],
      ['Aufstellung', null]].filter(function (t) { return t[1] !== ''; });
    var bar = document.createElement('div'); bar.className = 'dialog-tabs'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Ansicht');
    var panes = tabs.map(function (t) {
      var d = document.createElement('div');
      if (t[1] === null) { d.appendChild(heading); d.appendChild(roster); } else d.innerHTML = t[1];
      root.insertBefore(d, anchor);
      return d;
    });
    root.insertBefore(bar, panes[0]);
    tabs.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = t[0];
      b.addEventListener('click', function () { pick(i); }); bar.appendChild(b);
    });
    function pick(i) { panes.forEach(function (p, k) { p.hidden = k !== i; }); $$('button', bar).forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); }); }
    pick(0);
  };
  function nextGame(id) {
    var f = upcoming(id)[0]; if (!f) return '';
    return '<h3 class="roster-heading">Nächstes Spiel · ' + esc(f.day + ', ' + day(f.date)) + ' · ' + esc(f.time) + ' Uhr · ' + (f.home ? 'zu Hause' : 'auswärts') + '</h3>' + duel(f) +
      '<p><button type="button" class="text-link cal-open" data-calendar="' + id + '">Termine in den Kalender</button></p>';
  }
  /* Mannschaftsbilder: links neben der Liste (wechselt mit der Auswahl) und oben im Mannschaftsfenster */
  var PHOTO = {
    I: ['erste-mannschaft-2026', 2000, 1243, 'Unsere Erste.'], II: ['mannschaft-2', 1600, 994, 'Unsere Zweite.'], III: ['mannschaft-3', 1600, 994, 'Unsere Dritte.'],
    IV: ['mannschaft-4', 1600, 994, 'Unsere Vierte.'], V: ['mannschaft-5', 1600, 994, 'Unsere Fünfte.'], U19: ['jugend-banner-2026', 1536, 592, 'Unser Nachwuchs.']
  };
  function photoAttrs(id) {
    var p = PHOTO[id];
    return { src: 'assets/' + p[0] + '-900.webp', srcset: 'assets/' + p[0] + '-900.webp 900w, assets/' + p[0] + '.webp ' + p[1] + 'w', width: p[1], height: p[2], alt: TEAM[id] + ' des Güstrower SC 09' };
  }
  function teamPhoto() {
    var fig = $('.current-team-photo'); if (!fig) return;
    var img = $('img', fig), cap = $('figcaption', fig), now = 'I';
    function pick(id) {
      if (id === now || !PHOTO[id]) return; now = id;
      var a = photoAttrs(id), t = D.teams.filter(function (x) { return x.id === id; })[0];
      Object.keys(a).forEach(function (k) { img.setAttribute(k, a[k]); });
      cap.innerHTML = PHOTO[id][3] + '<span>' + esc(t.league.replace(/ (Herren|Erwachsene)/, '')) + ' · Saison ' + esc(D.season) + '</span>';
    }
    $$('.team-row[data-team]').forEach(function (b) {
      ['pointerenter', 'focus', 'click'].forEach(function (e) { b.addEventListener(e, function () { pick(b.dataset.team); }); });
    });
  }
  function teamRows() {
    $$('.team-row[data-team]').forEach(function (b) {
      var badge = $('.team-standing', b);
      if (badge && S.teams[b.dataset.team]) badge.insertAdjacentHTML('afterend', teamForm(b.dataset.team));
    });
  }

  /* ---------- Spielberichte: Spielverlauf, Karten: Sieg/Remis/Niederlage ---------- */
  function meetingOf(report) { var m = /meeting=(\d+)/.exec(report.dataset.sourceUrl || ''); return m && m[1]; }
  function flowChart(flow) {
    var y = 0, pts = [0].concat(flow.split('').map(function (c) { return y += c === '1' ? 1 : -1; }));
    var m = Math.max(3, Math.max.apply(null, pts.map(Math.abs))), W = 760, H = 150, step = (W - 60) / (pts.length - 1);
    var X = function (i) { return +(30 + i * step).toFixed(1); }, Y = function (v) { return +(H / 2 - v / m * (H / 2 - 14)).toFixed(1); };
    var w = wins(flow);
    return '<figure class="flow"><figcaption>Spielverlauf <span>aus Sicht des GSC</span></figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Spielverlauf in ' + flow.length + ' Spielen, ' + w + ' davon für den GSC"><line class="net" x1="0" x2="' + W + '" y1="' + H / 2 + '" y2="' + H / 2 + '"/><polyline pathLength="1" points="' +
      pts.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ') + '"/>' + flow.split('').map(function (c, i) {
        var a = pts.slice(0, i + 2), us = wins(flow.slice(0, i + 1)), them = i + 1 - us;
        return '<circle class="' + (c === '1' ? 'w' : 'l') + '" r="6" cx="' + X(i + 1) + '" cy="' + Y(a[i + 1]) + '"><title>' + us + ':' + them + ' nach Spiel ' + (i + 1) + '</title></circle>';
      }).join('') + '</svg><p><span class="w">Punkt GSC</span><span class="l">Punkt Gegner</span><span>über der Linie: GSC führt</span></p></figure>';
  }
  function reports() {
    $$('#spielberichte details.match-report').forEach(function (r) {
      var id = meetingOf(r), flow = id && S.flows[id];
      if (!flow) return;
      r.addEventListener('toggle', function () {
        if (!r.open || $('.flow', r)) return;
        var meta = $('.report-meta', r); if (meta) meta.insertAdjacentHTML('afterend', flowChart(flow) + '<p><button type="button" class="button forest" data-share="' + id + '">Bild für Instagram</button></p>');
      });
      if (r.open) r.dispatchEvent(new Event('toggle'));
    });
    // Umbruchstelle nach dem Schrägstrich, z. B. Lalendorf/Wattmannshagen
    $$('.news-item h3, .report-score-card > b').forEach(function (h) { h.innerHTML = h.innerHTML.replace(/([a-zäöüß])\/(?=[A-ZÄÖÜ])/g, '$1/<wbr>'); });
    $$('a.report-score-card').forEach(function (a) {
      var rep = document.getElementById((a.getAttribute('href') || '').slice(1)), res = rep && S.results[meetingOf(rep)];
      if (!res) return;
      a.classList.add('is-' + res);
      var s = $('strong', a); if (s) s.insertAdjacentHTML('afterend', '<em>' + RES[res] + '</em>');
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-player]');
    if (b) profile(b.dataset.player);
    var c = e.target.closest && e.target.closest('[data-calendar]');
    if (c) calendar(c.dataset.calendar || $('#match-team').value);
  });
  document.addEventListener('DOMContentLoaded', function () {
    [board, teamRows, teamPhoto, reports, homeDuel].forEach(function (fn) { try { fn(); } catch (e) { console.warn(fn.name, e); } });
  });
})();

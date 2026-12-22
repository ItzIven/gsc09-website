/* Bewegung: Ball im Kopfbereich, Zähler und Einblendungen. Bei "Bewegung reduzieren" bleibt alles ruhig. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;

  /* Der Punkt hinter "GROSSES WIR" ist der Ball: fliegt vom Tisch im Foto herüber, tippt zweimal auf und bleibt liegen. */
  function heroBall() {
    var dot = document.querySelector('.hero-ball'), hero = document.querySelector('.hero');
    if (!dot || !hero) return;
    var busy = false;
    function fly() {
      if (busy) return; busy = true;
      var h = hero.getBoundingClientRect(), b = dot.getBoundingClientRect(), small = innerWidth < 601;
      var floor = Math.min(h.bottom - b.bottom - 8, small ? 70 : 150);           // Aufsetzhöhe unter dem Ruhepunkt
      var from = Math.min(h.right - b.right - 20, small ? 120 : 760);
      // Bögen: [Startpunkt x, y, Endpunkt x, y, Scheitelhöhe, Dauer]
      var arcs = [[from, -90, from * .5, floor, 40, 520], [from * .5, floor, from * .16, floor, floor + 60, 560], [from * .16, floor, 0, 0, floor + 26, 520]];
      var frames = [], total = arcs.reduce(function (s, a) { return s + a[5]; }, 0), t0 = 0;
      arcs.forEach(function (a, k) {
        var N = 14, base = Math.max(a[1], a[3]), top = Math.min(a[1], a[3]) - (k ? 0 : a[4]);
        if (k) top = base - a[4] - (k === 1 ? 0 : 20);
        var up = Math.sqrt(Math.max(0, a[1] - top)), down = Math.sqrt(a[3] - top), apex = up / (up + down);
        for (var i = 0; i <= N; i++) {
          var t = i / N, x = a[0] + (a[2] - a[0]) * t, u = t < apex ? (apex - t) / (apex || 1) * up : (t - apex) / (1 - apex) * down;
          var y = top + u * u, hit = (i === N && k < 2) || (i === 0 && k > 0);
          frames.push({ offset: Math.min(1, (t0 + t * a[5]) / total), transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (hit ? '1.25,.75' : '1,1') + ')' });
        }
        t0 += a[5];
      });
      dot.animate(frames, { duration: total, easing: 'linear' }).onfinish = function () {
        busy = false;
        dot.animate([{ transform: 'scale(1.3,.7)' }, { transform: 'scale(.92,1.08)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      };
    }
    dot.addEventListener('click', fly);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { if (scrollY < 200) setTimeout(fly, 350); });
  }

  function count(el) {
    var end = +el.dataset.count, t0 = performance.now(), dur = end > 100 ? 1300 : 700;
    (function step(now) {
      var p = Math.min(1, Math.max(0, (now - t0) / dur)), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString('de-DE');
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  document.addEventListener('DOMContentLoaded', function () {
    heroBall();
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target); e.target.classList.add('is-in');
        [].forEach.call(e.target.querySelectorAll('[data-count]'), count);
      });
    }, { rootMargin: '0px 0px -60px' });
    // Nur was noch unterhalb des Bildschirms liegt, wird vorbereitet – sichtbare Inhalte flackern nie.
    [].forEach.call(document.querySelectorAll('.current-news, #form-board, .stat-cols, .record-block, .team-list'), function (el) {
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('anim'); io.observe(el); }
    });
  });
})();

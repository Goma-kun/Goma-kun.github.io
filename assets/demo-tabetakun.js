// たべたくんの紹介ページ：その場で触れる見本（2026-12-05）
// ① グラムを入れるとカロリーと目安の割合が出る  ② 音声で入力の見本（文が項目に分かれて入る）
(function () {
  function still() {
    return document.documentElement.classList.contains('motion-off') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // ---- ① グラムを入れる ----
  var box = document.querySelector('.tb-demo');
  if (box) {
    var GOAL = 230, rows = Array.prototype.slice.call(box.querySelectorAll('.tb-row'));
    var gEl = box.querySelector('[data-out="g"]'), kEl = box.querySelector('[data-out="kcal"]'),
        pEl = box.querySelector('[data-out="pct"]'), bar = box.querySelector('.tb-bar i'),
        msg = box.querySelector('.tb-msg'), shown = { g: 0, k: 0, p: 0 }, raf = 0;
    function totals() {
      var g = 0, k = 0;
      rows.forEach(function (r) {
        var v = Math.max(0, Math.min(999, parseFloat(r.querySelector('input').value) || 0));
        g += v; k += v * parseFloat(r.dataset.kcal) / 100;
      });
      return { g: g, k: k, p: k / GOAL * 100 };
    }
    function paint(v) {
      gEl.textContent = Math.round(v.g); kEl.textContent = Math.round(v.k); pEl.textContent = Math.round(v.p);
    }
    function update() {
      var t = totals();
      bar.style.width = Math.min(100, t.p) + '%';
      box.classList.toggle('tb-full', t.p >= 100);
      msg.textContent = t.g === 0 ? 'いつもの量のボタンか、数字の欄を押してみてください。'
        : t.p >= 100 ? '目安に届きました。よく食べました。'
        : t.p >= 70 ? '目安まであと ' + Math.max(1, Math.round(GOAL - t.k)) + 'kcal です。'
        : 'まだ少なめです。目安まであと ' + Math.round(GOAL - t.k) + 'kcal。';
      box.classList.toggle('tb-touched', t.g > 0);
      cancelAnimationFrame(raf);
      if (still()) { shown = t; paint(t); return; }
      var from = { g: shown.g, k: shown.k, p: shown.p }, t0 = 0;
      raf = requestAnimationFrame(function step(now) {
        if (!t0) t0 = now;
        var x = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - x, 3);
        shown = { g: from.g + (t.g - from.g) * e, k: from.k + (t.k - from.k) * e, p: from.p + (t.p - from.p) * e };
        paint(shown);
        if (x < 1) raf = requestAnimationFrame(step);
      });
    }
    rows.forEach(function (r) {
      var input = r.querySelector('input'), btn = r.querySelector('button');
      input.addEventListener('input', update);
      input.addEventListener('focus', function () { input.select(); });
      btn.addEventListener('click', function () {
        input.value = input.value === btn.dataset.usual ? '' : btn.dataset.usual;
        r.classList.remove('tb-pop'); void r.offsetWidth; r.classList.add('tb-pop');
        update();
      });
    });
    box.querySelector('.tb-reset').addEventListener('click', function () {
      rows.forEach(function (r) { r.querySelector('input').value = ''; });
      update();
    });
    update();
  }

  // ---- ② 音声で入力の見本 ----
  var vo = document.querySelector('.vo-demo');
  if (vo) {
    var SENT = 'チキンのウェットを 40 グラム、ドライは 30、じゃなくて 20。うんちは 1 回で、体重は 4.5 キロ。今日はよく鳴いてた';
    var say = vo.querySelector('.vo-say'), go = vo.querySelector('.vo-go'),
        items = Array.prototype.slice.call(vo.querySelectorAll('.vo-item')), timers = [];
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function finish() {
      vo.classList.remove('vo-talking'); vo.classList.add('vo-done');
      go.disabled = false; go.textContent = 'もう一度';
    }
    go.addEventListener('click', function () {
      clear();
      items.forEach(function (el) { el.classList.remove('in'); });
      vo.classList.remove('vo-done');
      if (still()) {
        say.textContent = SENT; items.forEach(function (el) { el.classList.add('in'); }); finish(); return;
      }
      vo.classList.add('vo-talking'); go.disabled = true; go.textContent = '聞いています…';
      say.textContent = '';
      var i = 0;
      (function type() {
        say.textContent = SENT.slice(0, ++i);
        if (i < SENT.length) { timers.push(setTimeout(type, /[、。]/.test(SENT[i - 1]) ? 260 : 55)); return; }
        go.textContent = '整えています…';
        items.forEach(function (el, n) { timers.push(setTimeout(function () { el.classList.add('in'); }, 600 + n * 280)); });
        timers.push(setTimeout(finish, 600 + items.length * 280));
      })();
    });
  }
})();

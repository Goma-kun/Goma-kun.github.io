// トップページの動き（2026-12-05）
// 透明な球の中でアイコンが回る／見出しが 1 文字ずつ入る／カードが順に現れて虹色の光が走る／マウスでカードが傾く
(function () {
  var KEY = 'nishira-motion-off', root = document.documentElement;
  var osReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var off = false;
  try { off = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (off) root.classList.add('motion-off');
  var reduce = osReduce || off;   // 読み込んだ時点で動きを止めているか
  var resume = null;              // 球の回転を再開する関数

  // ---- フッターの「動きを止める」ボタン（どのページにも出す） ----
  var fw = document.querySelector('footer .wrap');
  if (fw && !osReduce) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'motion-toggle';
    var label = function () { b.textContent = off ? '▶ 動きを戻す' : '⏸ 動きを止める'; b.setAttribute('aria-pressed', off ? 'true' : 'false'); };
    label();
    b.addEventListener('click', function () {
      off = !off;
      try { off ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) {}
      root.classList.toggle('motion-off', off);
      label();
      if (!off && resume) resume();
    });
    fw.appendChild(b);
  }

  // ---- 見出しを 1 文字ずつ ----
  var h1 = document.querySelector('.hero h1');
  if (h1 && !reduce) {
    var text = h1.textContent;
    var tokens = text.match(/[A-Za-z0-9]+|\s+|[^\sA-Za-z0-9][、。]?/g) || [];
    h1.setAttribute('aria-label', text);
    h1.textContent = '';
    var i = 0;
    tokens.forEach(function (t) {
      if (/^\s+$/.test(t)) { h1.appendChild(document.createTextNode(t)); return; }
      var s = document.createElement('span');
      s.className = 'ch'; s.textContent = t; s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i++);
      h1.appendChild(s);
    });
  }

  // ---- 透明な球：アイコンを球面に並べて回す ----
  var orb = document.querySelector('.orb');
  if (orb) {
    var imgs = Array.prototype.slice.call(orb.querySelectorAll('a'));
    var tip = orb.querySelector('.orb-tip'), hold = null, moved = 0;
    var n = imgs.length, pts = [];
    for (var k = 0; k < n; k++) {            // 球面にほぼ均等に置く
      var y = 1 - (k + 0.5) * 2 / n, r = Math.sqrt(1 - y * y), a = k * 2.399963;
      pts.push([Math.cos(a) * r, y * 0.9, Math.sin(a) * r]);
    }
    var rotY = 0, rotX = -0.18, vel = 0.35, tiltT = -0.18, last = 0, drag = null;
    function draw() {
      var R = orb.clientWidth * 0.30, cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      for (var k = 0; k < n; k++) {
        var p = pts[k];
        var x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy;
        var y2 = p[1] * cx - z * sx, z2 = p[1] * sx + z * cx;
        var sc = 0.78 + 0.34 * (z2 + 1) / 2;
        var im = imgs[k];
        im.style.transform = 'translate(' + (x * R).toFixed(1) + 'px,' + (y2 * R).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
        im.style.opacity = (0.55 + 0.45 * (z2 + 1) / 2).toFixed(2);
        im.style.zIndex = im === hold ? 99 : Math.round(z2 * 10) + 10;
        if (im === hold) im.style.opacity = 1;
      }
    }
    function tick(t) {
      var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      if (off) { running = false; return; }
      if (hold && !drag) { vel += (0 - vel) * Math.min(1, dt * 10); rotY += vel * dt; }
      else if (!drag) { rotY += vel * dt; vel += (0.35 * (vel < 0 ? -1 : 1) - vel) * dt * 0.8; }
      rotX += (tiltT - rotX) * Math.min(1, dt * 4);
      draw();
      requestAnimationFrame(tick);
    }
    imgs.forEach(function (a) {
      var on = function () { hold = a; if (tip) { tip.textContent = a.dataset.name + ' のページへ →'; tip.classList.add('on'); } draw(); };
      var out = function () { if (hold === a) hold = null; if (tip) tip.classList.remove('on'); draw(); };
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
      a.addEventListener('pointerleave', out);
      a.addEventListener('focus', on); a.addEventListener('blur', out);
    });
    draw();
    var running = false;
    resume = function () { if (!running && !osReduce) { running = true; last = 0; requestAnimationFrame(tick); } };
    if (!osReduce) {
      if (!off) resume();
      // つかんで回せる（少し動かしてから回転が始まる。動かさずに離せばリンクとして開く）
      orb.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, t: e.timeStamp, id: e.pointerId, on: false }; moved = 0; });
      orb.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, dtm = Math.max(1, e.timeStamp - drag.t);
        moved += Math.abs(dx);
        if (!drag.on) {
          if (moved < 6) return;
          drag.on = true; orb.style.cursor = 'grabbing';
          try { orb.setPointerCapture(drag.id); } catch (err) {}
        }
        rotY += dx * 0.012; vel = Math.max(-6, Math.min(6, dx / dtm * 12));
        drag.x = e.clientX; drag.t = e.timeStamp;
      });
      var end = function () { if (drag && !drag.on) drag = null; else if (drag) { drag = null; orb.style.cursor = ''; } };
      orb.addEventListener('pointerup', end); orb.addEventListener('pointercancel', end);
      orb.addEventListener('click', function (e) { if (moved >= 6) { e.preventDefault(); moved = 0; } }, true);
      // マウスの位置で少し傾く
      var header = orb.closest('header');
      header.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var b = header.getBoundingClientRect();
        tiltT = -0.18 + ((e.clientY - b.top) / b.height - 0.5) * 0.7;
      });
    }
  }

  // ---- スクロールで順に現れる ----
  var targets = Array.prototype.slice.call(document.querySelectorAll('section h2, section .h2ja, section .sectnote, .wcard, .stance'));
  if (!('IntersectionObserver' in window) || reduce) return;
  targets.forEach(function (el) { el.classList.add('rv'); });
  var io = new IntersectionObserver(function (entries) {
    var order = 0;
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, d = (order++) * 90;
      io.unobserve(el);
      setTimeout(function () {
        el.classList.add('in');
        if (el.classList.contains('wcard')) {
          setTimeout(function () { el.classList.add('sheen'); }, 350);
          setTimeout(function () { el.classList.remove('sheen'); }, 1600);
        }
      }, d);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  targets.forEach(function (el) { io.observe(el); });
  // 万一 4 秒たっても現れないもの（裏のタブで開いたときなど）は、そのまま見せる
  setTimeout(function () {
    targets.forEach(function (el) {
      var b = el.getBoundingClientRect();
      if (b.top < innerHeight && !el.classList.contains('in')) el.classList.add('in');
    });
  }, 4000);

  // ---- マウスでカードが傾き、光がついてくる ----
  if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.wcard').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        if (off) return;
        var b = c.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
        c.style.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - py) * 6).toFixed(2) + 'deg');
        c.style.setProperty('--hx', (115 - px * 130).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', function () {
        c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); c.style.removeProperty('--hx');
      });
    });
  }
})();

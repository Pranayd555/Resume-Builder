/* Glowing trails on the night sections of the static marketing pages.
   A plain-script copy of src/components/public/NightBackdrop.js: small lights
   travel along the 44px grid and turn at crossings, and each crossing they pass
   glows briefly. Draws only while the section is on screen and the tab is
   visible, and not at all for people who prefer reduced motion. */
(function () {
  if (!window.requestAnimationFrame || !window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var CELL = 44;
  var BLUE = [138, 164, 240];
  var WHITE = [236, 240, 247];
  var YELLOW = [255, 212, 59];
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var TAIL = 30;
  var HEAT_FADE_MS = 900;

  function start(wrap) {
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'trails';
    wrap.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 0, h = 0, cols = 0, rows = 0, raf = 0, onScreen = true;
    var last = performance.now();
    var heat = new Float32Array(0);
    var lights = [];

    function spawn() {
      var d = DIRS[Math.floor(Math.random() * 4)];
      return {
        c: Math.floor(cols * (0.2 + 0.7 * Math.random())),
        r: Math.floor(rows * (0.1 + 0.6 * Math.random())),
        dx: d[0], dy: d[1], p: 0,
        speed: 70 + 50 * Math.random(),
        tail: [],
        gold: Math.random() < 0.25
      };
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      cols = Math.floor(w / CELL) + 1;
      rows = Math.floor(h / CELL) + 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      heat = new Float32Array(cols * rows);
      lights = [];
      var n = Math.max(4, Math.round((cols * rows) / 50));
      for (var i = 0; i < n; i += 1) lights.push(spawn());
    }

    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }

    function dot(x, y, i, color) {
      var t = Math.min(1, i);
      var c = [0, 1, 2].map(function (k) { return Math.round(BLUE[k] + (color[k] - BLUE[k]) * t); });
      if (i > 0.25) {
        ctx.fillStyle = rgba(c, 0.18 * i);
        ctx.beginPath(); ctx.arc(x, y, 1.2 + 3.2 * i, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = rgba(c, 0.09 + 0.85 * i);
      ctx.beginPath(); ctx.arc(x, y, 0.5 + 0.9 * i, 0, Math.PI * 2); ctx.fill();
    }

    function move(dt) {
      for (var i = 0; i < lights.length; i += 1) {
        var k = lights[i];
        k.p += (k.speed * dt) / 1000 / CELL;
        var gone = false;
        while (k.p >= 1) {
          k.p -= 1;
          k.c += k.dx;
          k.r += k.dy;
          if (k.c < 0 || k.r < 0 || k.c >= cols || k.r >= rows) { lights[i] = spawn(); gone = true; break; }
          heat[k.r * cols + k.c] = 1;
          var roll = Math.random(), s;
          if (roll < 0.25) { s = k.dx; k.dx = -k.dy; k.dy = s; } else if (roll < 0.5) { s = k.dx; k.dx = k.dy; k.dy = -s; }
        }
        if (!gone) {
          k.tail.unshift([(k.c + k.dx * k.p) * CELL + 0.5, (k.r + k.dy * k.p) * CELL + 0.5]);
          if (k.tail.length > TAIL) k.tail.pop();
        }
      }
      var fade = Math.exp(-dt / HEAT_FADE_MS);
      for (var j = 0; j < heat.length; j += 1) heat[j] *= fade;
    }

    function draw(now) {
      raf = 0;
      var dt = Math.min(64, now - last);
      last = now;
      move(dt);
      ctx.clearRect(0, 0, w, h);
      for (var r = 0; r < rows; r += 1) {
        for (var c = 0; c < cols; c += 1) dot(c * CELL + 0.5, r * CELL + 0.5, heat[r * cols + c], WHITE);
      }
      ctx.lineWidth = 1.5;
      lights.forEach(function (k) {
        var col = k.gold ? YELLOW : WHITE;
        for (var j = 1; j < k.tail.length; j += 1) {
          ctx.strokeStyle = rgba(col, (1 - j / k.tail.length) * 0.95);
          ctx.beginPath(); ctx.moveTo(k.tail[j - 1][0], k.tail[j - 1][1]); ctx.lineTo(k.tail[j][0], k.tail[j][1]); ctx.stroke();
        }
        if (k.tail[0]) dot(k.tail[0][0], k.tail[0][1], 0.9, col);
      });
      if (onScreen && !document.hidden) raf = requestAnimationFrame(draw);
    }

    function play() {
      if (raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(draw);
    }

    if (window.ResizeObserver) new ResizeObserver(function () { resize(); play(); }).observe(wrap);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; play(); }).observe(wrap);
    }
    document.addEventListener('visibilitychange', play);
    resize();
    play();
  }

  var all = document.querySelectorAll('.night-grid');
  for (var i = 0; i < all.length; i += 1) start(all[i]);
}());

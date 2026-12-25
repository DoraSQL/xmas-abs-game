/* =========================================================
 * 聖誕節嚕 6 塊肌猛男 — 遊戲主程式
 * 純前端：不需要後端、不需要 API 金鑰
 * ========================================================= */
(function () {
  "use strict";

  var CFG = window.GAME_CONFIG;
  var Art = window.HeroArt;
  var STORE_KEY = "xmasAbs-v1";
  var RUB_STEP = 34;          // 手指滑動多少像素算「嚕一下」
  var COMBO_WINDOW = 900;     // 多久沒嚕連擊就斷（毫秒）
  var MAX_PER_SEC = 20;       // 每秒最多算幾下（防止亂刷）

  function $(id) { return document.getElementById(id); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  /* ---------------- 存檔 ---------------- */
  var save = loadSave();
  function loadSave() {
    var d = { total: 0, unlocked: 1, best: 0, muted: false, musicOn: true, seenConfess: false, plays: 0 };
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        for (var k in d) if (Object.prototype.hasOwnProperty.call(o, k)) d[k] = o[k];
      }
    } catch (e) { /* 無痕模式等情況：就不存 */ }
    d.total = Math.max(0, d.total | 0);
    d.best = Math.max(0, d.best | 0);
    d.unlocked = clamp(d.unlocked | 0, 1, 4);
    return d;
  }
  var saveTimer = null;
  function persist(immediate) {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    var write = function () {
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
    };
    if (immediate) write(); else saveTimer = setTimeout(write, 400);
  }

  /* ---------------- 元素 ---------------- */
  var el = {
    app: $("app"), stage: $("stage"), heroWrap: $("heroWrap"), heroImg: $("heroImg"), zone: $("zone"),
    absLayer: $("absLayer"), absImg: $("absImg"), heroFrame: $("heroFrame"), loading: $("loading"),
    bubble: $("bubble"), comboBox: $("comboBox"), comboNum: $("comboNum"), confessBtn: $("confessBtn"),
    lvName: $("lvName"), heatText: $("heatText"), heatFill: $("heatFill"), heatHeart: $("heatHeart"),
    heat: document.querySelector(".heat"), stageBtns: $("stageBtns"), muteBtn: $("muteBtn"),
    musicBtn: $("musicBtn"), bgm: $("bgm"),
    hudZen: $("hudZen"), hudChallenge: $("hudChallenge"), totalNum: $("totalNum"), resetBtn: $("resetBtn"),
    timerNum: $("timerNum"), timerFill: $("timerFill"), scoreNum: $("scoreNum"), bestNum: $("bestNum"),
    startBtn: $("startBtn"), timerBox: document.querySelector(".ch-timer"),
    levelBanner: $("levelBanner"), countdown: $("countdown"), toast: $("toast"),
    resultModal: $("resultModal"), resScore: $("resScore"), resNew: $("resNew"), resTitle: $("resTitle"),
    resDesc: $("resDesc"), resStats: $("resStats"), cardBtn: $("cardBtn"), againBtn: $("againBtn"), toZenBtn: $("toZenBtn"),
    cardModal: $("cardModal"), cardImg: $("cardImg"), cardDownload: $("cardDownload"), cardShare: $("cardShare"), cardClose: $("cardClose"),
    confessModal: $("confessModal"), cfTitle: $("cfTitle"), cfText: $("cfText"), cfYes: $("cfYes"), cfNo: $("cfNo"),
    modeBtns: document.querySelectorAll(".mode-btn"), fx: $("fx")
  };

  /* ---------------- 狀態 ---------------- */
  var state = {
    mode: "zen",
    view: 1,               // 目前畫面顯示的階段
    combo: 0,
    lastHitAt: -9999,
    sinceBubble: 0,
    nextBubbleIn: 6,
    lastMissAt: 0,
    hitsThisVisit: 0,
    tokens: 6,
    tokenAt: now(),
    ch: { phase: "idle", score: 0, endAt: 0, stage: 1, lastTick: -1, peakCombo: 0 },
    lastJiggle: 0,
    rubDir: 1,
    images: {},             // 1~4 => 自訂圖片網址（沒有就 null）
    cardBlobUrl: null,
    cardBlob: null
  };

  /* =========================================================
   * 音效（Web Audio API 即時合成，不需要任何音檔）
   * ========================================================= */
  var Snd = (function () {
    var ctx = null, master = null, noiseBuf = null, lastRub = 0;
    function ensure() {
      if (save.muted) return null;
      try {
        if (!ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.5;
          master.connect(ctx.destination);
          var len = Math.floor(ctx.sampleRate * 0.25);
          noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
          var data = noiseBuf.getChannelData(0);
          for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === "suspended") ctx.resume();
      } catch (e) { return null; }
      return ctx;
    }
    function tone(f, t0, dur, type, vol, f2) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
    function noise(t0, dur, vol, type, f1, f2) {
      var src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf;
      flt.type = type || "bandpass";
      flt.Q.value = 1.1;
      flt.frequency.setValueAtTime(f1 || 900, t0);
      if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.03);
    }
    function bell(f, t0, vol) {
      tone(f, t0, 0.5, "sine", vol);
      tone(f * 2.01, t0, 0.3, "sine", vol * 0.35);
      tone(f * 3.0, t0, 0.15, "triangle", vol * 0.15);
    }
    var api = {
      unlock: function () { ensure(); },
      play: function (name, arg) {
        if (save.muted || !ensure()) return;
        var t = ctx.currentTime + 0.005;
        switch (name) {
          case "tap":
            var f = 560 + Math.min(arg || 0, 40) * 14;
            tone(f, t, 0.1, "triangle", 0.22, f * 1.6);
            tone(f * 2, t, 0.05, "sine", 0.06);
            break;
          case "rub":
            var nt = now();
            if (nt - lastRub < 55) return;
            lastRub = nt;
            noise(t, 0.09, 0.12, "bandpass", 900 + Math.random() * 400, 2600);
            tone(300 + Math.min(arg || 0, 40) * 6, t, 0.12, "sine", 0.12, 170);
            break;
          case "miss":
            tone(320, t, 0.14, "sine", 0.12, 200);
            break;
          case "combo":
            bell(988, t, 0.14); bell(1319, t + 0.08, 0.14);
            break;
          case "level":
            [523, 659, 784, 1047, 1319].forEach(function (n, i) { bell(n, t + i * 0.085, 0.16); });
            for (var i = 0; i < 5; i++) noise(t + i * 0.07, 0.06, 0.06, "highpass", 6000);
            break;
          case "tick":
            tone(880, t, 0.06, "square", 0.08);
            break;
          case "count":
            tone(660, t, 0.14, "triangle", 0.2);
            break;
          case "go":
            tone(1046, t, 0.3, "triangle", 0.22); tone(1568, t + 0.05, 0.25, "sine", 0.12);
            break;
          case "end":
            [784, 988, 1175, 1568].forEach(function (n, i) { bell(n, t + i * 0.11, 0.17); });
            break;
          case "jingle":
            // 〈Jingle Bells〉開頭（1857 年老歌，公共領域）
            var E = 659, G = 784, Cn = 523, D = 587, b = 0.17;
            var seq = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [Cn, 1.5], [D, 0.5], [E, 3]];
            var tt = t;
            seq.forEach(function (n) { bell(n[0], tt, 0.15); tt += n[1] * b; });
            break;
          case "pop":
            tone(700, t, 0.08, "sine", 0.15, 1400);
            break;
        }
      },
      // 給背景音樂用：不管音效有沒有靜音都拿得到
      context: function () {
        try {
          if (!ctx) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = save.muted ? 0 : 0.5;
            master.connect(ctx.destination);
            var len = Math.floor(ctx.sampleRate * 0.25);
            noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            var data = noiseBuf.getChannelData(0);
            for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          }
          if (ctx.state === "suspended") ctx.resume();
        } catch (e) { return null; }
        return ctx;
      },
      setMuted: function (m) {
        if (ctx && master) master.gain.value = m ? 0 : 0.5;
      }
    };
    return api;
  })();

  /* =========================================================
   * 特效層（飄雪 + 粒子）— 一張全螢幕 canvas
   * ========================================================= */
  var FX = (function () {
    var cv = el.fx, g = cv.getContext ? cv.getContext("2d") : null;
    var W = 0, H = 0, dpr = 1, flakes = [], parts = [], running = false, last = 0;
    var MAX_PARTS = 420;
    var FONT = "sans-serif";
    try { FONT = getComputedStyle(document.body).fontFamily || FONT; } catch (e) { /* ignore */ }
    var COLORS = ["#ffd54a", "#ff2e63", "#ffffff", "#ff8fb1", "#6ee7a8", "#8fd3ff"];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var want = W < 500 ? 45 : 80;
      while (flakes.length < want) flakes.push(newFlake(true));
      flakes.length = want;
    }
    function newFlake(anyY) {
      return { x: Math.random() * W, y: anyY ? Math.random() * H : -10, r: rand(1, 3.4), vy: rand(18, 55), sw: rand(0.4, 1.4), ph: Math.random() * 6.28, a: rand(0.35, 0.9) };
    }
    function add(p) {
      if (parts.length >= MAX_PARTS) parts.shift();
      parts.push(p);
    }
    function base(type, x, y, vx, vy, life, size, color) {
      return { type: type, x: x, y: y, vx: vx, vy: vy, life: life, max: life, size: size, color: color, rot: Math.random() * 6.28, vr: rand(-6, 6), grav: 260 };
    }

    function drawHeart(x, y, s) {
      g.beginPath();
      g.moveTo(x, y + s * 0.9);
      g.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 1.0, y - s * 0.95, x, y - s * 0.35);
      g.bezierCurveTo(x + s * 1.0, y - s * 0.95, x + s * 1.25, y + s * 0.1, x, y + s * 0.9);
      g.fill();
    }
    function drawStar(x, y, s) {
      g.beginPath();
      g.moveTo(x, y - s);
      g.quadraticCurveTo(x, y, x + s, y);
      g.quadraticCurveTo(x, y, x, y + s);
      g.quadraticCurveTo(x, y, x - s, y);
      g.quadraticCurveTo(x, y, x, y - s);
      g.fill();
    }
    function drawFlake(x, y, s, rot) {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.lineWidth = Math.max(1.2, s * 0.18); g.lineCap = "round";
      for (var i = 0; i < 6; i++) {
        g.rotate(Math.PI / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s);
        g.moveTo(0, -s * 0.55); g.lineTo(s * 0.25, -s * 0.8);
        g.moveTo(0, -s * 0.55); g.lineTo(-s * 0.25, -s * 0.8);
        g.stroke();
      }
      g.restore();
    }

    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      g.clearRect(0, 0, W, H);

      // 飄雪
      g.fillStyle = "#fff";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.ph += dt * f.sw;
        f.y += f.vy * dt;
        f.x += Math.sin(f.ph) * 12 * dt;
        if (f.y > H + 6) { flakes[i] = newFlake(false); continue; }
        g.globalAlpha = f.a;
        g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
      }

      // 粒子
      for (var j = parts.length - 1; j >= 0; j--) {
        var p = parts[j];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(j, 1); continue; }
        var k = p.life / p.max;
        p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        g.globalAlpha = Math.min(1, k * 1.6);
        g.fillStyle = p.color; g.strokeStyle = p.color;
        var s = p.size * (p.type === "ring" ? 1 : (0.6 + 0.4 * k));
        if (p.type === "heart") drawHeart(p.x, p.y, s);
        else if (p.type === "spark") drawStar(p.x, p.y, s);
        else if (p.type === "snow") drawFlake(p.x, p.y, s, p.rot);
        else if (p.type === "confetti") {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          g.fillRect(-s / 2, -s / 4, s, s / 2);
          g.restore();
        } else if (p.type === "ring") {
          g.lineWidth = 3 * k + 1;
          g.beginPath(); g.arc(p.x, p.y, p.size * (1.4 - k) * 2.2, 0, 6.283); g.stroke();
        } else if (p.type === "text") {
          g.font = "900 " + p.size + "px " + FONT;
          g.textAlign = "center"; g.textBaseline = "middle";
          g.lineWidth = 4; g.strokeStyle = "#4a0710";
          g.strokeText(p.text, p.x, p.y);
          g.fillText(p.text, p.x, p.y);
        }
      }
      g.globalAlpha = 1;
      requestAnimationFrame(frame);
    }

    var api = {
      start: function () {
        if (!g || running) return;
        running = true; resize();
        last = now();
        requestAnimationFrame(frame);
      },
      resize: resize,
      burst: function (x, y, n) {
        for (var i = 0; i < n; i++) {
          var a = rand(-Math.PI * 0.95, -Math.PI * 0.05), sp = rand(140, 360);
          var type = pick(["heart", "spark", "snow", "heart", "spark"]);
          var col = type === "heart" ? pick(["#ff2e63", "#ff5c8a", "#ff8fb1"]) : type === "snow" ? "#ffffff" : pick(["#ffd54a", "#fff3b0", "#ffffff"]);
          add(base(type, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.55, 1.0), rand(6, 13), col));
        }
      },
      ring: function (x, y, color) {
        var p = base("ring", x, y, 0, 0, 0.45, 26, color || "#ffe38a"); p.grav = 0; add(p);
      },
      text: function (str, x, y, size, color) {
        var p = base("text", x + rand(-14, 14), y, rand(-20, 20), -170, 0.8, size || 22, color || "#ffe38a");
        p.grav = 120; p.vr = 0; p.text = str; add(p);
      },
      confetti: function (n) {
        for (var i = 0; i < n; i++) {
          var p = base("confetti", rand(0, W), rand(-60, -10), rand(-60, 60), rand(80, 260), rand(1.6, 2.8), rand(8, 14), pick(COLORS));
          p.grav = 60; add(p);
        }
      },
      fireworks: function (x, y, n) {
        n = n || 50;
        for (var i = 0; i < n; i++) {
          var a = (i / n) * Math.PI * 2, sp = rand(160, 380);
          var type = i % 3 === 0 ? "heart" : "spark";
          var p = base(type, x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.8, 1.3), rand(6, 11), pick(COLORS));
          p.grav = 140; add(p);
        }
        api.ring(x, y, "#fff3b0");
      },
      heartRain: function (n) {
        for (var i = 0; i < n; i++) {
          var p = base("heart", rand(0, W), rand(-H * 0.6, -10), rand(-30, 30), rand(60, 180), rand(2.4, 3.8), rand(10, 20), pick(["#ff2e63", "#ff5c8a", "#ff8fb1", "#ffd1e0"]));
          p.grav = 40; add(p);
        }
      },
      count: function () { return parts.length; }
    };
    return api;
  })();

  /* =========================================================
   * 圖片：優先讀 assets/stageN.png，沒有就用內建 SVG
   * ========================================================= */
  // 同一階段的 .png / .jpg / .webp 一起找，用排在最前面、真的存在的那張
  function probe(list, timeoutMs) {
    return new Promise(function (resolve) {
      var status = list.map(function () { return 0; }); // 0 找找看中、1 有、-1 沒有
      var done = false;
      var timer = setTimeout(function () { finish(null); }, timeoutMs);
      function finish(v) { if (done) return; done = true; clearTimeout(timer); resolve(v); }
      function check() {
        for (var i = 0; i < list.length; i++) {
          if (status[i] === 0) return;        // 前面那張還不知道，先等
          if (status[i] === 1) return finish(list[i]);
        }
        finish(null);
      }
      if (!list.length) return finish(null);
      list.forEach(function (src, i) {
        var img = new Image();
        img.onload = function () { status[i] = img.naturalWidth > 0 ? 1 : -1; check(); };
        img.onerror = function () { status[i] = -1; check(); };
        img.src = src;
      });
    });
  }
  // 一張一張找圖（先找現在要顯示的那張），手機網路慢也不會因為等太久就放棄
  state.probes = {};
  state.probeDone = {};
  function resolveImages(first) {
    var order = [first].concat([1, 2, 3, 4].filter(function (n) { return n !== first; }));
    var chain = Promise.resolve();
    order.forEach(function (n) {
      var done;
      state.probes[n] = new Promise(function (r) { done = r; });
      chain = chain.then(function () {
        return probe((CFG.images && CFG.images[n]) || [], 20000).then(function (src) {
          state.images[n] = src;
          state.probeDone[n] = true;
          done(src);
        });
      });
    });
    return state.probes[first];
  }
  function stageSrc(n) { return state.images[n] || Art.dataUrl(n); }
  function isCustom(n) { return !!state.images[n]; }

  function setHero(n, animate) {
    n = clamp(n, 1, 4);
    state.shownStage = n;
    el.confessBtn.classList.toggle("hidden", !(n === 4 && state.mode === "zen" && save.unlocked >= 4));
    if (state.probes[n] && !state.probeDone[n]) {
      // 這張圖還在下載：下載好再換，避免先閃內建插畫
      el.loading.classList.remove("hidden");
      state.probes[n].then(function () {
        if (state.shownStage === n) setHero(n, animate);
      });
      return;
    }
    el.loading.classList.add("hidden");
    var img = el.heroImg;
    var src = stageSrc(n);
    var waiting = 2;
    var onReady = function () {
      if (--waiting > 0) return;      // 底圖跟 Q 彈層都載好才一起顯示
      img.classList.add("ready");
      layoutZone();
      el.absLayer.classList.add("ready");
    };
    el.absLayer.classList.remove("ready");
    if (el.absImg.getAttribute("src") !== src) {
      el.absImg.onload = onReady;
      el.absImg.onerror = onReady;
      el.absImg.src = src;
    } else waiting--;
    if (img.getAttribute("src") !== src) {
      img.onload = onReady;
      img.onerror = function () {
        // 自訂圖片突然壞掉 → 改用內建插畫
        if (state.images[n]) { state.images[n] = null; setHero(n, animate); }
      };
      img.src = src;
    } else onReady();
    if (animate && el.heroWrap.animate) {
      el.heroWrap.animate([
        { transform: "scale(.94)", filter: "brightness(1.8)" },
        { transform: "scale(1.02)", filter: "brightness(1.2)" },
        { transform: "scale(1)", filter: "brightness(1)" }
      ], { duration: 480, easing: "cubic-bezier(.3,1.4,.5,1)" });
    }
  }

  /* ---------------- 腹肌區位置 ---------------- */
  var zoneRect = null; // 以視窗座標表示的腹肌區
  function layoutZone() {
    var st = el.stage.getBoundingClientRect();
    var img = el.heroImg;
    var nw = img.naturalWidth || Art.width, nh = img.naturalHeight || Art.height;
    var sc = Math.min(st.width / nw, st.height / nh);
    if (!isFinite(sc) || sc <= 0) sc = 1;
    var dw = nw * sc, dh = nh * sc;
    var ox = (st.width - dw) / 2, oy = (st.height - dh) / 2;
    var shown = state.shownStage || 1, custom = isCustom(shown);
    var z = custom ? ((CFG.customZones && CFG.customZones[shown]) || CFG.customZone) : CFG.builtinZone;
    // 讓圖片框剛好等於圖片實際大小（自己的圖才能有圓角金框）
    img.style.left = ox + "px"; img.style.top = oy + "px";
    img.style.width = dw + "px"; img.style.height = dh + "px";
    img.classList.toggle("custom", custom);
    var fr = el.heroFrame;
    fr.classList.toggle("hidden", !custom);
    fr.style.left = ox + "px"; fr.style.top = oy + "px";
    fr.style.width = dw + "px"; fr.style.height = dh + "px";
    var left = ox + z.left * dw, top = oy + z.top * dh, w = z.width * dw, h = z.height * dh;
    // Q 彈層比腹肌區大一圈，裡面放同一張圖，位置對齊底圖
    var mx = w * 0.22, my = h * 0.22;
    var L = Math.max(ox, left - mx), T = Math.max(oy, top - my);
    var R = Math.min(ox + dw, left + w + mx), B = Math.min(oy + dh, top + h + my);
    var al = el.absLayer, ai = el.absImg;
    al.style.left = L + "px"; al.style.top = T + "px";
    al.style.width = (R - L) + "px"; al.style.height = (B - T) + "px";
    ai.style.left = (ox - L) + "px"; ai.style.top = (oy - T) + "px";
    ai.style.width = dw + "px"; ai.style.height = dh + "px";
    state.absBox = { cx: st.left + left + w / 2, cy: st.top + top + h / 2, hw: w / 2, hh: h / 2 };
    el.zone.style.left = left + "px";
    el.zone.style.top = top + "px";
    el.zone.style.width = w + "px";
    el.zone.style.height = h + "px";
    zoneRect = { x: st.left + left, y: st.top + top, w: w, h: h };
    state.heroRect = { x: st.left + ox, y: st.top + oy, w: dw, h: dh };
  }
  function inZone(x, y) {
    if (!zoneRect) layoutZone();
    var pad = 8;
    return x >= zoneRect.x - pad && x <= zoneRect.x + zoneRect.w + pad && y >= zoneRect.y - pad && y <= zoneRect.y + zoneRect.h + pad;
  }
  function inHero(x, y) {
    var r = state.heroRect;
    return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  /* =========================================================
   * 等級
   * ========================================================= */
  function levels() { return state.mode === "zen" ? CFG.zenLevels : CFG.challengeLevels; }
  function progress() { return state.mode === "zen" ? save.total : state.ch.score; }
  function levelOf(p) {
    var arr = levels(), lv = 1;
    for (var i = 1; i < arr.length; i++) if (p >= arr[i]) lv = i + 1;
    return clamp(lv, 1, 4);
  }

  function renderHeat() {
    var p = progress(), arr = levels(), lv = levelOf(p), pct, text;
    if (lv >= 4) {
      pct = 100;
      text = state.mode === "zen" ? "MAX ❤ 心動破表" : "MAX ❤";
    } else {
      var a = arr[lv - 1], b = arr[lv];
      pct = clamp((p - a) / (b - a) * 100, 0, 100);
      text = p + " / " + b;
    }
    el.heatFill.style.width = pct + "%";
    el.heatHeart.style.left = pct + "%";
    el.heatText.textContent = text;
    el.lvName.textContent = CFG.stages[lv].name;
    el.heat.classList.toggle("max", lv >= 4);
  }

  function renderStageBtns() {
    var html = "";
    var icons = { 1: "🎅", 2: "🧥", 3: "✨", 4: "💌" };
    for (var n = 1; n <= 4; n++) {
      var locked = n > save.unlocked;
      var active = state.mode === "zen" ? n === state.view : n === state.ch.stage;
      html += '<button type="button" class="stage-btn' + (locked ? " locked" : "") + (active ? " active" : "") + '" data-stage="' + n + '"' +
        (state.mode === "challenge" ? " disabled" : "") + ">" + (locked ? "🔒" : icons[n]) + " Lv." + n + "</button>";
    }
    el.stageBtns.innerHTML = html;
    el.stageBtns.classList.toggle("hidden", state.mode === "challenge");
  }

  function renderCounts() {
    el.totalNum.textContent = save.total;
    el.scoreNum.textContent = state.ch.score;
    el.bestNum.textContent = save.best;
  }

  /* =========================================================
   * 台詞氣泡
   * ========================================================= */
  var bubbleTimer = null;
  function showBubble(text, ms) {
    var b = el.bubble;
    b.textContent = text;
    b.classList.remove("show", "hide");
    b.classList.toggle("left", Math.random() < 0.35);
    void b.offsetWidth; // 重新觸發動畫
    b.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      b.classList.remove("show"); b.classList.add("hide");
    }, ms || 1700);
    state.sinceBubble = 0;
    state.nextBubbleIn = Math.round(rand(6, 12));
  }
  function randomLine() {
    var st = CFG.stages[state.shownStage || 1];
    return Math.random() < 0.75 ? pick(st.lines) : pick(CFG.commonLines);
  }

  /* =========================================================
   * 核心：嚕一下
   * ========================================================= */
  function takeToken() {
    var t = now();
    state.tokens = Math.min(6, state.tokens + (t - state.tokenAt) / 1000 * MAX_PER_SEC);
    state.tokenAt = t;
    if (state.tokens < 1) return false;
    state.tokens -= 1;
    return true;
  }

  function canPlay() {
    if (anyModalOpen()) return false;
    if (state.mode === "challenge" && state.ch.phase !== "running") return false;
    return true;
  }

  function hit(kind, x, y, dx) {
    if (!canPlay()) return false;
    if (!takeToken()) return false;
    var t = now();
    state.combo = (t - state.lastHitAt < COMBO_WINDOW) ? state.combo + 1 : 1;
    state.lastHitAt = t;
    state.hitsThisVisit++;

    var p;
    if (state.mode === "zen") {
      save.total++;
      p = save.total;
      persist(false);
    } else {
      state.ch.score++;
      p = state.ch.score;
      state.ch.peakCombo = Math.max(state.ch.peakCombo, state.combo);
    }
    renderCounts();

    jiggle(kind, x, y, dx);
    FX.burst(x, y, kind === "tap" ? 7 : 4);
    if (kind === "tap") FX.ring(x, y);
    FX.text("+1", x, y - 20, 22);
    Snd.play(kind === "tap" ? "tap" : "rub", state.combo);

    // 連擊
    el.comboNum.textContent = state.combo;
    el.comboBox.classList.toggle("on", state.combo >= 2);
    el.comboBox.classList.remove("pop"); void el.comboBox.offsetWidth; el.comboBox.classList.add("pop");
    if (state.combo > 0 && state.combo % 10 === 0) {
      FX.text(pick(CFG.comboShouts), x, y - 60, 30, "#ffffff");
      FX.burst(x, y, 14);
      Snd.play("combo");
    }

    // 台詞
    state.sinceBubble++;
    if (state.sinceBubble >= state.nextBubbleIn) showBubble(randomLine());

    if (state.hitsThisVisit === 4) el.zone.classList.add("off");

    checkLevel(p);
    renderHeat();
    return true;
  }

  function miss(x, y) {
    if (!canPlay()) return;
    var t = now();
    FX.burst(x, y, 2);
    if (t - state.lastMissAt > 1500) {
      state.lastMissAt = t;
      showBubble(pick(CFG.missLines), 1400);
      Snd.play("miss");
      el.zone.classList.remove("off");
      setTimeout(function () { if (state.hitsThisVisit >= 4) el.zone.classList.add("off"); }, 1600);
    }
  }

  /* ---------------- 腹肌 Q 彈（彈簧物理） ---------------- */
  // x：左右被拖的距離（像素）；s：擠壓量（正數＝被壓扁）
  var jelly = { x: 0, vx: 0, s: 0, vs: 0, tx: 0, touching: false };
  function jiggle(kind, x, y, dx) {
    if (kind === "tap") {
      jelly.vs += 0.9;                 // 戳一下：往下壓扁再彈回來
      buzz(8);
    } else {
      jelly.vs += 0.3;                 // 嚕的時候輕輕壓
    }
  }
  // 手機輕輕震一下（Android 才有，iPhone 瀏覽器不支援就自動略過）
  var lastBuzz = 0;
  function buzz(ms) {
    if (save.muted || !navigator.vibrate) return;
    var t = now();
    if (t - lastBuzz < 70) return;
    lastBuzz = t;
    try { navigator.vibrate(ms); } catch (e) { /* ignore */ }
  }
  function jellyFollow(x, active) {
    var b = state.absBox;
    if (!b || !active) { jelly.touching = false; jelly.tx = 0; return; }
    jelly.touching = true;
    jelly.tx = clamp((x - b.cx) / b.hw, -1, 1) * Math.min(8, b.hw * 0.1);
  }
  var jellyLast = 0;
  function stepJelly(t) {
    var dt = Math.min(0.033, (t - jellyLast) / 1000 || 0.016);
    jellyLast = t;
    // 彈簧：拉回目標位置，加上阻尼
    var kx = 170, dxp = 11, ks = 260, ds = 13;
    jelly.vx += ((jelly.tx - jelly.x) * kx - jelly.vx * dxp) * dt;
    jelly.x += jelly.vx * dt;
    jelly.vs += ((0 - jelly.s) * ks - jelly.vs * ds) * dt;
    jelly.s += jelly.vs * dt;
    var maxX = state.absBox ? Math.min(10, state.absBox.hw * 0.12) : 10;
    jelly.x = clamp(jelly.x, -maxX * 2, maxX * 2);
    jelly.s = clamp(jelly.s, -0.06, 0.09);
    if (Math.abs(jelly.x) < 0.05 && Math.abs(jelly.vx) < 0.05 && Math.abs(jelly.s) < 0.0005 && Math.abs(jelly.vs) < 0.001 && jelly.tx === 0) {
      jelly.x = jelly.vx = jelly.s = jelly.vs = 0;
      if (jelly.resting) return;       // 靜止時不用一直重畫
      jelly.resting = true;
      el.absLayer.style.transform = "";
      return;
    }
    jelly.resting = false;
    var sx = 1 + jelly.s * 0.7, sy = 1 - jelly.s;
    var shown = maxX * Math.tanh(jelly.x / maxX); // 越拉越緊，不會突然卡住
    el.absLayer.style.transform = "translate(" + shown.toFixed(2) + "px,0) skewX(" + (shown * 0.35).toFixed(2) + "deg) scale(" + sx.toFixed(4) + "," + sy.toFixed(4) + ")";
  }

  function checkLevel(p) {
    var lv = levelOf(p);
    if (state.mode === "zen") {
      var cur = state.zenStage || 1;
      if (lv > cur) {
        state.zenStage = lv;
        state.view = lv;
        if (lv > save.unlocked) save.unlocked = lv;
        persist(true);
        setHero(lv, true);
        renderStageBtns();
        celebrate(lv, true);
        if (lv === 4 && !save.seenConfess) {
          setTimeout(function () {
            if (state.mode === "zen" && !anyModalOpen()) openConfess();
            else save.seenConfess = false;
          }, 1600);
        }
      } else if (lv >= 4) {
        var over = p - CFG.zenLevels[3];
        if (over > 0 && over % CFG.maxBonusEvery === 0) {
          var r = el.stage.getBoundingClientRect();
          FX.fireworks(r.left + r.width / 2, r.top + r.height * 0.35, 60);
          Snd.play("level");
          showBubble("又多嚕了 " + CFG.maxBonusEvery + " 下！我要融化了～", 2200);
        }
      }
    } else {
      if (lv > state.ch.stage) {
        state.ch.stage = lv;
        if (lv > save.unlocked) { save.unlocked = lv; persist(true); }
        setHero(lv, true);
        renderStageBtns();
        celebrate(lv, false);
      }
    }
  }

  function celebrate(lv, big) {
    var r = el.stage.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
    FX.fireworks(cx, cy, big ? 60 : 36);
    if (big) {
      FX.confetti(90);
      setTimeout(function () { FX.fireworks(cx - r.width * 0.3, cy - 40, 30); }, 250);
      setTimeout(function () { FX.fireworks(cx + r.width * 0.3, cy - 20, 30); }, 450);
    }
    Snd.play("level");
    buzz(big ? 60 : 30);
    var st = CFG.stages[lv];
    var lb = el.levelBanner;
    lb.querySelector(".lb-title").textContent = "升級！" + st.name;
    lb.querySelector(".lb-sub").textContent = st.levelUp;
    lb.classList.remove("show"); void lb.offsetWidth; lb.classList.add("show");
    if (el.app.animate) {
      el.app.animate([{ filter: "brightness(1.8)" }, { filter: "brightness(1)" }], { duration: 400 });
    }
    setTimeout(function () { showBubble(st.levelUp, 2400); }, big ? 900 : 300);
  }

  /* =========================================================
   * 觸控／滑鼠輸入
   * ========================================================= */
  var pointers = {};
  function pid(e) { return e.pointerId === undefined ? "m" : e.pointerId; }

  el.stage.addEventListener("pointerdown", function (e) {
    Snd.unlock();
    if (e.button !== undefined && e.button > 0) return;
    e.preventDefault();
    var x = e.clientX, y = e.clientY;
    pointers[pid(e)] = { x: x, y: y, acc: 0 };
    try { if (el.stage.setPointerCapture && e.pointerId !== undefined) el.stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (inZone(x, y)) { jellyFollow(x, true); hit("tap", x, y); }
    else if (inHero(x, y)) miss(x, y);
  });
  el.stage.addEventListener("pointermove", function (e) {
    var p = pointers[pid(e)];
    if (!p) return;
    e.preventDefault();
    var x = e.clientX, y = e.clientY;
    var dx = x - p.x, dy = y - p.y;
    p.x = x; p.y = y;
    if (inZone(x, y)) {
      if (canPlay()) {
        jellyFollow(x, true);
        jelly.vx += clamp(dx, -30, 30) * 1.2; // 跟著手指的速度晃
      }
      p.acc += Math.abs(dx) + Math.abs(dy) * 0.6;
      var guard = 0;
      while (p.acc >= RUB_STEP && guard++ < 3) {
        p.acc -= RUB_STEP;
        hit("rub", x, y, dx);
      }
      if (p.acc > RUB_STEP) p.acc = RUB_STEP;
    } else {
      p.acc = 0;
      jellyFollow(x, false);
    }
  });
  function endPointer(e) {
    delete pointers[pid(e)];
    if (!Object.keys(pointers).length) jellyFollow(0, false); // 放開手：肚子彈回原位
  }
  el.stage.addEventListener("pointerup", endPointer);
  el.stage.addEventListener("pointercancel", endPointer);
  el.stage.addEventListener("lostpointercapture", endPointer);
  el.stage.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  // 防止縮放、捲動、反白
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("dblclick", function (e) { e.preventDefault(); });
  document.addEventListener("touchmove", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest(".modal")) return; // 彈窗內允許捲動
    e.preventDefault();
  }, { passive: false });
  var lastTouchEnd = 0;
  document.addEventListener("touchend", function (e) {
    var t = now();
    var target = e.target;
    var isControl = target && target.closest && target.closest("button, a");
    if (!isControl && t - lastTouchEnd < 320) e.preventDefault();
    lastTouchEnd = t;
  }, { passive: false });
  document.addEventListener("selectstart", function (e) { e.preventDefault(); });

  /* =========================================================
   * 模式切換
   * ========================================================= */
  function switchMode(mode) {
    if (state.mode === mode) return;
    if (state.mode === "challenge") stopChallenge();
    state.mode = mode;
    state.combo = 0;
    el.comboBox.classList.remove("on");
    for (var i = 0; i < el.modeBtns.length; i++) {
      el.modeBtns[i].classList.toggle("active", el.modeBtns[i].getAttribute("data-mode") === mode);
    }
    el.hudZen.classList.toggle("hidden", mode !== "zen");
    el.hudChallenge.classList.toggle("hidden", mode !== "challenge");
    if (mode === "zen") {
      setHero(state.view, true);
      showBubble("歡迎回來～慢慢嚕不用急 ❤", 1800);
    } else {
      resetChallenge();
      setHero(1, true);
      showBubble("準備好手指了嗎？按「開始挑戰」！", 2200);
    }
    renderStageBtns();
    renderHeat();
    renderCounts();
  }

  /* ---------------- 30 秒挑戰 ---------------- */
  var cdTimers = [];
  function resetChallenge() {
    state.ch.phase = "idle";
    state.ch.score = 0;
    state.ch.stage = 1;
    state.ch.lastTick = -1;
    state.ch.peakCombo = 0;
    el.timerNum.textContent = CFG.challengeSeconds.toFixed(1);
    el.timerFill.style.width = "100%";
    el.timerBox.classList.remove("hurry");
    el.startBtn.disabled = false;
    el.startBtn.textContent = "開始挑戰！";
  }
  function stopChallenge() {
    cdTimers.forEach(clearTimeout); cdTimers = [];
    state.ch.phase = "idle";
    el.countdown.classList.remove("tick");
  }
  function startChallenge() {
    Snd.unlock();
    stopChallenge();
    resetChallenge();
    setHero(1, false);
    renderHeat(); renderCounts(); renderStageBtns();
    state.ch.phase = "countdown";
    el.startBtn.disabled = true;
    el.startBtn.textContent = "準備…";
    var steps = ["3", "2", "1", "GO!"];
    steps.forEach(function (s, i) {
      cdTimers.push(setTimeout(function () {
        el.countdown.textContent = s;
        el.countdown.classList.remove("tick"); void el.countdown.offsetWidth; el.countdown.classList.add("tick");
        Snd.play(i < 3 ? "count" : "go");
        if (i === 3) {
          state.ch.phase = "running";
          state.ch.endAt = now() + CFG.challengeSeconds * 1000;
          state.combo = 0;
          el.startBtn.textContent = "狂嚕中！🔥";
        }
      }, i * 700));
    });
  }
  function tickChallenge() {
    if (state.mode !== "challenge" || state.ch.phase !== "running") return;
    var left = Math.max(0, (state.ch.endAt - now()) / 1000);
    el.timerNum.textContent = left.toFixed(1);
    el.timerFill.style.width = (left / CFG.challengeSeconds * 100) + "%";
    var whole = Math.ceil(left);
    if (left <= 5 && whole !== state.ch.lastTick) {
      state.ch.lastTick = whole;
      el.timerBox.classList.add("hurry");
      if (whole > 0) Snd.play("tick");
    }
    if (left <= 0) finishChallenge();
  }
  function titleFor(score) {
    var t = CFG.titles[0];
    for (var i = 0; i < CFG.titles.length; i++) if (score >= CFG.titles[i].min) t = CFG.titles[i];
    return t;
  }
  function finishChallenge() {
    state.ch.phase = "ended";
    el.timerNum.textContent = "0.0";
    el.timerFill.style.width = "0%";
    el.startBtn.disabled = true;
    el.startBtn.textContent = "時間到！";
    Snd.play("end");
    var score = state.ch.score;
    var isNew = score > save.best;
    if (isNew) save.best = score;
    save.plays = (save.plays | 0) + 1;
    persist(true);
    var r = el.stage.getBoundingClientRect();
    FX.fireworks(r.left + r.width / 2, r.top + r.height * 0.4, 60);
    FX.confetti(60);
    var t = titleFor(score);
    state.ch.lastTitle = t;
    state.ch.lastNew = isNew;
    setTimeout(function () {
      if (state.mode !== "challenge" || state.ch.phase !== "ended") return;
      el.resScore.textContent = score;
      el.resNew.classList.toggle("hidden", !isNew);
      el.resTitle.textContent = t.name;
      el.resDesc.textContent = t.desc;
      el.resStats.textContent = "平均每秒 " + (score / CFG.challengeSeconds).toFixed(1) + " 下・最高連擊 " + state.ch.peakCombo + "・最佳紀錄 " + save.best + " 下";
      openModal(el.resultModal);
      renderCounts();
    }, 900);
  }

  /* =========================================================
   * IG 限動戰績圖卡（1080 x 1920）
   * ========================================================= */
  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function wrapLines(g, text, maxW) {
    var out = [], line = "";
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (g.measureText(test).width > maxW && line) { out.push(line); line = text[i]; } else line = test;
    }
    if (line) out.push(line);
    return out;
  }
  function seeded(seed) {
    return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  }

  function drawCard(heroImg, framed) {
    var W = 1080, H = 1920;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var g = cv.getContext("2d");
    var font = getComputedStyle(document.body).fontFamily || "sans-serif";
    var score = state.ch.score, t = state.ch.lastTitle || titleFor(score);

    // 背景
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#9c1325"); bg.addColorStop(0.55, "#c4162a"); bg.addColorStop(1, "#4a0710");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var glow = g.createRadialGradient(W / 2, 760, 50, W / 2, 760, 620);
    glow.addColorStop(0, "rgba(255,227,138,.75)"); glow.addColorStop(1, "rgba(255,227,138,0)");
    g.fillStyle = glow; g.fillRect(0, 0, W, H);

    // 雪點
    var rnd = seeded(score + 7);
    g.fillStyle = "#fff";
    for (var i = 0; i < 140; i++) {
      g.globalAlpha = 0.25 + rnd() * 0.6;
      g.beginPath(); g.arc(rnd() * W, rnd() * H, 2 + rnd() * 6, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;

    // 金框
    g.strokeStyle = "#f5c542"; g.lineWidth = 10;
    roundRect(g, 40, 40, W - 80, H - 80, 48); g.stroke();
    g.lineWidth = 3; g.strokeStyle = "rgba(255,227,138,.7)";
    roundRect(g, 62, 62, W - 124, H - 124, 36); g.stroke();

    // 彩燈
    var bulbs = ["#ffd54a", "#ff4d6d", "#6ee7a8", "#8fd3ff"];
    for (var b = 0; b < 13; b++) {
      g.fillStyle = bulbs[b % 4];
      g.beginPath(); g.arc(110 + b * 72, 108 + (b % 2) * 14, 13, 0, 6.283); g.fill();
    }

    g.textAlign = "center"; g.textBaseline = "middle";
    // 標題
    g.font = "900 76px " + font;
    g.lineWidth = 12; g.strokeStyle = "#4a0710"; g.fillStyle = "#ffe38a";
    g.strokeText("聖誕節嚕 6 塊肌猛男", W / 2, 215); g.fillText("聖誕節嚕 6 塊肌猛男", W / 2, 215);
    g.font = "800 46px " + font; g.fillStyle = "#fff";
    g.fillText("★ 30 秒狂嚕挑戰・戰績 ★", W / 2, 300);

    // 角色
    if (heroImg) {
      var boxW = 720, boxH = 820;
      var nw = heroImg.naturalWidth || heroImg.width || 400, nh = heroImg.naturalHeight || heroImg.height || 560;
      var sc = Math.min(boxW / nw, boxH / nh);
      var dw = nw * sc, dh = nh * sc;
      var ix = (W - dw) / 2, iy = 350 + (boxH - dh) / 2;
      if (framed) {
        g.save();
        g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 40; g.shadowOffsetY = 18;
        g.fillStyle = "#f5c542";
        roundRect(g, ix - 10, iy - 10, dw + 20, dh + 20, 40); g.fill();
        g.restore();
        g.save();
        roundRect(g, ix, iy, dw, dh, 32); g.clip();
        g.drawImage(heroImg, ix, iy, dw, dh);
        g.restore();
      } else {
        g.save();
        g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 40; g.shadowOffsetY = 18;
        g.drawImage(heroImg, ix, iy, dw, dh);
        g.restore();
      }
    }

    // 分數
    g.font = "800 54px " + font; g.fillStyle = "#fff";
    g.fillText("我在 30 秒內嚕了", W / 2, 1250);
    var num = String(score);
    g.font = "900 200px " + font;
    var numW = g.measureText(num).width;
    g.font = "900 70px " + font;
    var unitW = g.measureText("下！").width;
    var startX = (W - (numW + 24 + unitW)) / 2;
    g.textAlign = "left";
    g.font = "900 200px " + font;
    g.lineWidth = 18; g.strokeStyle = "#4a0710"; g.fillStyle = "#ffe38a";
    g.strokeText(num, startX, 1395); g.fillText(num, startX, 1395);
    g.font = "900 70px " + font; g.fillStyle = "#fff";
    g.fillText("下！", startX + numW + 24, 1430);
    g.textAlign = "center";

    // 稱號緞帶
    g.font = "900 70px " + font;
    var label = "稱號：" + t.name;
    var lw = Math.min(W - 140, g.measureText(label).width + 120);
    var gr = g.createLinearGradient(0, 1500, 0, 1630);
    gr.addColorStop(0, "#fff1b0"); gr.addColorStop(1, "#e0a81e");
    g.fillStyle = gr;
    roundRect(g, (W - lw) / 2, 1510, lw, 120, 60); g.fill();
    g.fillStyle = "#4a0710";
    g.fillText(label, W / 2, 1572, W - 180);

    // 說明
    g.font = "700 42px " + font; g.fillStyle = "#fff";
    var lines = wrapLines(g, t.desc, W - 220);
    lines.slice(0, 2).forEach(function (ln, i) { g.fillText(ln, W / 2, 1690 + i * 56); });

    // 頁尾
    var d = new Date();
    var ds = d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2);
    g.font = "700 36px " + font; g.fillStyle = "rgba(255,227,138,.95)";
    g.fillText("Merry Christmas ★ " + ds + "・換你來挑戰！", W / 2, 1815);
    return cv;
  }

  function canvasToBlob(cv) {
    return new Promise(function (resolve, reject) {
      try {
        if (cv.toBlob) {
          cv.toBlob(function (b) { b ? resolve(b) : reject(new Error("no blob")); }, "image/png");
        } else {
          var data = cv.toDataURL("image/png");
          var bin = atob(data.split(",")[1]), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: "image/png" }));
        }
      } catch (e) { reject(e); }
    });
  }

  function makeCard() {
    var stage = state.ch.stage || 1;
    el.cardBtn.disabled = true;
    el.cardBtn.textContent = "圖卡製作中…";
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    function attempt(useBuiltin) {
      var src = useBuiltin ? Art.dataUrl(stage) : stageSrc(stage);
      var framed = !useBuiltin && isCustom(stage);
      return loadImg(src).catch(function () { return null; }).then(function (im) {
        return canvasToBlob(drawCard(im, framed));
      });
    }
    fontsReady.then(function () {
      // 直接用 file:// 開啟時，瀏覽器不允許把自己的照片畫進圖卡，這時改用內建插畫
      return attempt(false).catch(function () { return attempt(true); });
    }).then(function (blob) {
      if (state.cardBlobUrl) URL.revokeObjectURL(state.cardBlobUrl);
      state.cardBlob = blob;
      state.cardBlobUrl = URL.createObjectURL(blob);
      el.cardImg.src = state.cardBlobUrl;
      el.cardDownload.href = state.cardBlobUrl;
      el.cardDownload.setAttribute("download", "嚕肌戰績-" + state.ch.score + "下.png");
      var canShare = false;
      try {
        var file = new File([blob], "嚕肌戰績.png", { type: "image/png" });
        canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      } catch (e) { canShare = false; }
      el.cardShare.classList.toggle("hidden", !canShare);
      closeModal(el.resultModal);
      openModal(el.cardModal);
    }).catch(function () {
      toast("圖卡做不出來，換個瀏覽器試試看 🙏");
    }).then(function () {
      el.cardBtn.disabled = false;
      el.cardBtn.textContent = "📸 生成 IG 限動戰績圖";
    });
  }

  function shareCard() {
    if (!state.cardBlob) return;
    try {
      var file = new File([state.cardBlob], "嚕肌戰績.png", { type: "image/png" });
      navigator.share({ files: [file], title: "聖誕節嚕 6 塊肌猛男", text: "我在 30 秒內嚕了 " + state.ch.score + " 下！換你來挑戰！" })
        .catch(function (err) {
          if (err && err.name === "AbortError") return; // 使用者自己取消
          toast("這裡不能直接分享，請先下載或長按圖片儲存");
        });
    } catch (e) { toast("這個瀏覽器不支援直接分享，請先下載圖片"); }
  }

  /* =========================================================
   * 告白彩蛋
   * ========================================================= */
  function openConfess() {
    var c = CFG.confession;
    el.cfTitle.textContent = c.title;
    el.cfText.textContent = c.text;
    el.cfYes.textContent = c.yes;
    el.cfNo.textContent = c.no;
    openModal(el.confessModal);
    Snd.play("jingle");
    FX.heartRain(40);
    save.seenConfess = true;
    persist(true);
  }

  /* =========================================================
   * 彈窗、提示
   * ========================================================= */
  function openModal(m) { m.classList.remove("hidden"); }
  function closeModal(m) { m.classList.add("hidden"); }
  function anyModalOpen() {
    return !el.resultModal.classList.contains("hidden") || !el.cardModal.classList.contains("hidden") || !el.confessModal.classList.contains("hidden");
  }
  var toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove("show"); }, 2200);
  }

  /* =========================================================
   * 按鈕
   * ========================================================= */
  /* =========================================================
   * 背景音樂（assets/bgm_lite.mp3，循環播放）
   * 第一次點畫面才開始放；找不到檔案就安靜跳過
   * ========================================================= */
  var BGM_VOLUME = 0.45;
  var Music = (function () {
    var a = el.bgm, started = false, missing = !a, wired = false, gainNode = null;
    if (a) {
      a.loop = true;
      a.volume = BGM_VOLUME;
      a.addEventListener("error", function () { missing = true; render(); });
      if (a.error) missing = true;
    }
    // iPhone 不讓網頁改 audio 的音量，改用 Web Audio 把聲音調小（只在網站上用，雙擊開檔時不用）
    function fixIOSVolume() {
      if (wired || !a || Math.abs(a.volume - BGM_VOLUME) < 0.02) return;
      if (!/^https?:$/.test(location.protocol)) return;
      try {
        var ctx = Snd.context();
        if (!ctx) return;
        var srcNode = ctx.createMediaElementSource(a);
        gainNode = ctx.createGain();
        gainNode.gain.value = BGM_VOLUME;
        srcNode.connect(gainNode); gainNode.connect(ctx.destination);
        wired = true;
      } catch (e) { /* 不行就算了，照原本音量播 */ }
    }
    function play() {
      if (!a || missing || !save.musicOn) return;
      fixIOSVolume();
      try {
        var pr = a.play();
        if (pr && pr.then) pr.then(function () { started = true; render(); }, function () { /* 瀏覽器不准或檔案壞了：安靜跳過 */ });
        else started = true;
      } catch (e) { /* ignore */ }
    }
    function pause() { if (a) { try { a.pause(); } catch (e) { /* ignore */ } } }
    function render() {
      var b = el.musicBtn;
      if (!b) return;
      b.textContent = missing ? "🎵 沒音樂" : (save.musicOn ? "🎵 音樂開" : "🎵 音樂關");
      b.classList.toggle("off", !save.musicOn);
      b.classList.toggle("missing", missing);
      b.setAttribute("aria-pressed", save.musicOn ? "true" : "false");
    }
    return {
      firstTouch: function () { if (!started) play(); },
      toggle: function () {
        if (missing) { toast("沒有找到背景音樂檔（assets/bgm_lite.mp3）"); return; }
        save.musicOn = !save.musicOn;
        persist(true);
        if (save.musicOn) { play(); toast("背景音樂開 🎵"); } else { pause(); toast("背景音樂關"); }
        render();
      },
      onHidden: function () { pause(); },
      onVisible: function () { if (started && save.musicOn) play(); },
      render: render,
      isMissing: function () { return missing; },
      isPlaying: function () { return !!a && !a.paused; }
    };
  })();

  // 第一次點畫面（或開始嚕）就放音樂；點的是音樂按鈕本身就交給按鈕處理
  function onFirstInteraction(e) {
    var t = e && e.target;
    if (t && t.closest && t.closest("#musicBtn")) return;
    Music.firstTouch();
  }
  document.addEventListener("pointerdown", onFirstInteraction, true);
  document.addEventListener("keydown", onFirstInteraction, true);
  el.musicBtn.addEventListener("click", function () { Music.toggle(); });

  function renderMute() {
    el.muteBtn.textContent = save.muted ? "🔇" : "🔊";
    el.muteBtn.setAttribute("aria-pressed", save.muted ? "true" : "false");
  }
  el.muteBtn.addEventListener("click", function () {
    save.muted = !save.muted;
    Snd.setMuted(save.muted);
    persist(true);
    renderMute();
    if (!save.muted) Snd.play("pop");
    toast(save.muted ? "已靜音 🔇" : "音效開啟 🔊");
  });

  for (var mi = 0; mi < el.modeBtns.length; mi++) {
    el.modeBtns[mi].addEventListener("click", function () { switchMode(this.getAttribute("data-mode")); });
  }

  el.stageBtns.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".stage-btn") : null;
    if (!btn || state.mode !== "zen") return;
    var n = parseInt(btn.getAttribute("data-stage"), 10);
    if (n > save.unlocked) {
      var need = CFG.zenLevels[n - 1] - save.total;
      toast("再嚕 " + Math.max(1, need) + " 下就能解鎖 Lv." + n + "！");
      Snd.play("miss");
      return;
    }
    state.view = n;
    setHero(n, true);
    renderStageBtns();
    Snd.play("pop");
    showBubble(CFG.stages[n].levelUp, 2000);
  });

  el.confessBtn.addEventListener("click", function () { openConfess(); });

  var resetArmed = null;
  el.resetBtn.addEventListener("click", function () {
    if (!resetArmed) {
      el.resetBtn.textContent = "再按一次確認";
      el.resetBtn.classList.add("confirm");
      resetArmed = setTimeout(function () {
        resetArmed = null;
        el.resetBtn.textContent = "重設紀錄";
        el.resetBtn.classList.remove("confirm");
      }, 3000);
      return;
    }
    clearTimeout(resetArmed); resetArmed = null;
    el.resetBtn.textContent = "重設紀錄";
    el.resetBtn.classList.remove("confirm");
    var muted = save.muted;
    save = { total: 0, unlocked: 1, best: 0, muted: muted, musicOn: save.musicOn !== false, seenConfess: false, plays: 0 };
    persist(true);
    state.zenStage = 1; state.view = 1; state.hitsThisVisit = 0;
    el.zone.classList.remove("off");
    setHero(1, true);
    renderAll();
    toast("紀錄已重設，從害羞聖誕帽重新開始～");
  });

  el.startBtn.addEventListener("click", startChallenge);
  el.againBtn.addEventListener("click", function () { closeModal(el.resultModal); startChallenge(); });
  el.toZenBtn.addEventListener("click", function () { closeModal(el.resultModal); switchMode("zen"); });
  el.cardBtn.addEventListener("click", makeCard);
  el.cardClose.addEventListener("click", function () { closeModal(el.cardModal); openModal(el.resultModal); });
  el.cardShare.addEventListener("click", shareCard);
  el.cardDownload.addEventListener("click", function (e) {
    // 放在 claude.ai 頁面裡時，要透過平台的下載功能存檔
    if (state.dl && state.cardBlob) {
      e.preventDefault();
      state.dl.save({ filename: "嚕肌戰績-" + state.ch.score + "下.png", data: state.cardBlob })
        .then(function () { toast("圖卡已存好 🎉"); })
        .catch(function (err) {
          if (err && err.code === "declined") return;
          toast("這裡不能直接下載，請長按圖片儲存");
        });
      return;
    }
    toast("圖卡下載中…手機也可以長按圖片儲存");
  });

  el.cfYes.addEventListener("click", function () {
    closeModal(el.confessModal);
    FX.heartRain(90);
    var r = el.stage.getBoundingClientRect();
    FX.fireworks(r.left + r.width / 2, r.top + r.height * 0.35, 70);
    Snd.play("level");
    showBubble(CFG.confession.afterYes, 3000);
  });
  el.cfNo.addEventListener("click", function () {
    closeModal(el.confessModal);
    showBubble("好～那你再多嚕我一下嘛 ❤", 2200);
  });

  /* =========================================================
   * 主迴圈 & 啟動
   * ========================================================= */
  function loop() {
    var t = now();
    if (state.combo > 0 && t - state.lastHitAt > COMBO_WINDOW) {
      state.combo = 0;
      el.comboBox.classList.remove("on");
    }
    tickChallenge();
    stepJelly(t);
    requestAnimationFrame(loop);
  }

  function fitHeight() {
    document.documentElement.style.setProperty("--app-h", window.innerHeight + "px");
  }

  function renderAll() {
    renderHeat();
    renderStageBtns();
    renderCounts();
    renderMute();
    Music.render();
  }

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    fitHeight();
    FX.resize();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layoutZone, 60);
    layoutZone();
  });
  window.addEventListener("orientationchange", function () { setTimeout(function () { fitHeight(); FX.resize(); layoutZone(); }, 300); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { persist(true); Music.onHidden(); }
    else Music.onVisible();
  });
  window.addEventListener("pagehide", function () { persist(true); });

  function init() {
    fitHeight();
    state.zenStage = levelOf(save.total);
    if (state.zenStage > save.unlocked) save.unlocked = state.zenStage;
    state.view = state.zenStage;
    renderAll();
    FX.start();
    var firstReady = resolveImages(state.view);
    setHero(state.view, false);           // 圖還在下載就先顯示「準備中」
    firstReady.then(function () {
      setHero(state.view, true);
      setTimeout(function () {
        showBubble(save.total > 0 ? "你又來嚕我啦～聖誕快樂！🎄" : "嗨～聖誕快樂！要…要嚕我的腹肌嗎？///", 2600);
      }, 500);
    });
    requestAnimationFrame(loop);
    try {
      if (window.claude && typeof window.claude.use === "function") {
        window.claude.use("downloads").then(function (ns) { state.dl = ns || null; }).catch(function () { state.dl = null; });
      }
    } catch (e) { state.dl = null; }
  }

  // 給測試或除錯用
  window.__absGame = {
    state: state,
    getSave: function () { return save; },
    hit: function (kind) {
      var r = zoneRect || { x: 0, y: 0, w: 0, h: 0 };
      return hit(kind || "tap", r.x + r.w / 2, r.y + r.h / 2);
    },
    switchMode: switchMode,
    startChallenge: startChallenge,
    finishNow: function () { state.ch.endAt = now(); },
    makeCard: makeCard,
    drawCard: drawCard,
    titleFor: titleFor,
    refillTokens: function () { state.tokens = 6; },
    music: Music
  };

  init();
})();

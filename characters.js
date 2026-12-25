/* =========================================================
 * 內建 SVG 聖誕猛男插畫（沒放自己的圖時自動使用）
 * 4 個階段：1 害羞聖誕帽 / 2 外套半開 / 3 閃耀油光六塊肌 / 4 終極告白
 * 畫布大小 400 x 560
 * ========================================================= */
(function () {
  "use strict";

  var C = {
    skinLine: "#b9724e",
    skinShade: "#d39a72",
    hair: "#5b3a29",
    red: "#d6283a",
    redLine: "#8f0f20",
    fur: "#fffaf0",
    furLine: "#e6d8c3",
    gold: "#f5c542",
    eye: "#3a2418",
    mouth: "#7a2a2a",
    blush: "#ff7a8a",
    heart: "#ff2e63"
  };

  function qPoint(p0, c, p1, t) {
    var a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t;
    return [a * p0[0] + b * c[0] + d * p1[0], a * p0[1] + b * c[1] + d * p1[1]];
  }

  function heart(cx, cy, s, fill, extra) {
    var p = function (x, y) { return (cx + x * s).toFixed(1) + " " + (cy + y * s).toFixed(1); };
    return '<path ' + (extra || "") + ' fill="' + fill + '" d="M ' + p(0, 1) +
      " C " + p(-1.25, 0.15) + ", " + p(-1.05, -0.95) + ", " + p(0, -0.38) +
      " C " + p(1.05, -0.95) + ", " + p(1.25, 0.15) + ", " + p(0, 1) + ' Z"/>';
  }

  function star(x, y, s, cls, delay) {
    return '<path class="' + cls + '" style="animation-delay:' + (delay || 0) + 's" fill="#fff7c2" d="M ' +
      x + " " + (y - s) + " Q " + x + " " + y + " " + (x + s) + " " + y + " Q " + x + " " + y + " " + x + " " + (y + s) +
      " Q " + x + " " + y + " " + (x - s) + " " + y + " Q " + x + " " + y + " " + x + " " + (y - s) + ' Z"/>';
  }

  // 一隻手臂：p0 肩 → c 控制點 → p1 手
  function arm(p0, c, p1, sleeve) {
    var d = "M " + p0.join(" ") + " Q " + c.join(" ") + " " + p1.join(" ");
    var out = '<path d="' + d + '" fill="none" stroke="' + (sleeve ? C.redLine : C.skinLine) + '" stroke-width="60" stroke-linecap="round"/>';
    out += '<path d="' + d + '" fill="none" stroke="' + (sleeve ? C.red : "url(#skinV)") + '" stroke-width="52" stroke-linecap="round"/>';
    if (sleeve) {
      var cuff = qPoint(p0, c, p1, 0.84);
      out += '<circle cx="' + cuff[0].toFixed(1) + '" cy="' + cuff[1].toFixed(1) + '" r="29" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="3"/>';
    }
    out += '<circle cx="' + p1[0] + '" cy="' + p1[1] + '" r="25" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
    return out;
  }

  var TORSO = "M 150 200 Q 78 204 64 262 Q 66 345 110 412 L 112 476 L 288 476 L 290 412 Q 334 345 336 262 Q 322 204 250 200 Z";
  var MIRROR = 'transform="translate(400 0) scale(-1 1)"';

  function defs(stage) {
    var glow = stage === 4 ? ["#ffd1e0", "#ff7aa8"] : ["#fff3b0", "#ffd54a"];
    return '<defs>' +
      '<linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdcbc"/><stop offset="1" stop-color="#eeb088"/></linearGradient>' +
      '<linearGradient id="skinV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd7b4"/><stop offset="1" stop-color="#efb28a"/></linearGradient>' +
      '<linearGradient id="abs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9b6"/><stop offset="1" stop-color="#e9a47a"/></linearGradient>' +
      '<linearGradient id="redG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef3e4f"/><stop offset="1" stop-color="#b3122a"/></linearGradient>' +
      '<radialGradient id="glow"><stop offset="0" stop-color="' + glow[0] + '" stop-opacity=".95"/><stop offset=".55" stop-color="' + glow[1] + '" stop-opacity=".28"/><stop offset="1" stop-color="' + glow[1] + '" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<style>' +
      '.blink{animation:blink 4.2s infinite;transform-box:fill-box;transform-origin:center}' +
      '@keyframes blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}' +
      '.spark{animation:tw 1.6s infinite ease-in-out;transform-box:fill-box;transform-origin:center}' +
      '@keyframes tw{0%,100%{opacity:.15;transform:scale(.45)}50%{opacity:1;transform:scale(1.15)}}' +
      '.shine{animation:sh 2.2s infinite ease-in-out}' +
      '@keyframes sh{0%,100%{opacity:.45}50%{opacity:1}}' +
      '.flo{animation:flo 3s infinite ease-in-out;transform-box:fill-box;transform-origin:center}' +
      '@keyframes flo{0%{opacity:0;transform:translateY(20px) scale(.6)}30%{opacity:1}100%{opacity:0;transform:translateY(-60px) scale(1.1)}}' +
      '.bob{animation:bob 1.8s infinite ease-in-out;transform-box:fill-box;transform-origin:center}' +
      '@keyframes bob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}' +
      '.drop{animation:drop 2.4s infinite ease-in-out}' +
      '@keyframes drop{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}' +
      '</style>';
  }

  function torsoSkin(stage) {
    var hl = stage >= 3 ? 0.9 : 0.4;
    var s = "";
    s += '<path d="' + TORSO + '" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
    // 胸肌
    var pec = '<path d="M 118 262 Q 150 236 194 248 Q 199 280 191 302 Q 150 314 120 294 Q 112 278 118 262 Z" fill="url(#skin)" stroke="' + C.skinShade + '" stroke-width="3"/>';
    s += pec + "<g " + MIRROR + ">" + pec + "</g>";
    // 側腹線
    var obl = '<path d="M 130 328 Q 140 392 152 446" fill="none" stroke="' + C.skinShade + '" stroke-width="3" stroke-linecap="round"/>';
    s += obl + "<g " + MIRROR + ">" + obl + "</g>";
    // 六塊肌
    var blocks = [[158, 318, 38, 38], [160, 362, 36, 38], [163, 406, 33, 38]];
    var col = "";
    blocks.forEach(function (b) {
      col += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" rx="14" fill="url(#abs)" stroke="#c98a60" stroke-width="3"/>';
      col += '<ellipse class="' + (stage >= 3 ? "shine" : "") + '" cx="' + (b[0] + 12) + '" cy="' + (b[1] + 11) + '" rx="8" ry="5" fill="#fff" opacity="' + hl + '"/>';
    });
    s += col + "<g " + MIRROR + ">" + col + "</g>";
    s += '<path d="M 200 312 L 200 448" stroke="' + C.skinShade + '" stroke-width="3" stroke-linecap="round"/>';
    s += '<ellipse cx="200" cy="458" rx="4" ry="6" fill="#c98a60"/>';
    if (stage >= 3) {
      // 油光
      var gloss = '<path class="shine" d="M 132 266 Q 150 252 172 256" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>';
      s += gloss + "<g " + MIRROR + ">" + gloss + "</g>";
      s += '<path class="shine" d="M 96 300 Q 92 330 104 360" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>';
    }
    return s;
  }

  function pants() {
    var s = '<path d="M 108 466 L 292 466 L 300 560 L 100 560 Z" fill="url(#redG)" stroke="' + C.redLine + '" stroke-width="3"/>';
    s += '<rect x="100" y="452" width="200" height="26" rx="13" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="2"/>';
    for (var x = 112; x <= 288; x += 22) s += '<circle cx="' + x + '" cy="455" r="8" fill="' + C.fur + '"/>';
    return s;
  }

  function fullJacket() {
    var s = '<path d="' + TORSO + '" fill="url(#redG)" stroke="' + C.redLine + '" stroke-width="4"/>';
    s += '<path d="M 128 240 Q 150 300 146 380" fill="none" stroke="#a5132a" stroke-width="3" opacity=".6"/>';
    s += '<path d="M 272 240 Q 250 300 254 380" fill="none" stroke="#a5132a" stroke-width="3" opacity=".6"/>';
    s += '<rect x="186" y="204" width="28" height="262" rx="12" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="2"/>';
    s += '<rect x="104" y="390" width="192" height="26" fill="#2b1b17"/>';
    s += '<rect x="182" y="386" width="36" height="34" rx="6" fill="none" stroke="' + C.gold + '" stroke-width="6"/>';
    s += '<rect x="104" y="452" width="192" height="26" rx="13" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="2"/>';
    s += '<rect x="146" y="190" width="108" height="28" rx="14" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="2"/>';
    return s;
  }

  function halfJacket() {
    var panel = '<path d="M 150 200 Q 78 204 64 262 Q 66 345 110 412 L 112 476 L 132 476 Q 134 400 138 330 Q 146 256 180 202 Z" fill="url(#redG)" stroke="' + C.redLine + '" stroke-width="4"/>' +
      '<path d="M 180 202 Q 146 256 138 330 Q 134 400 132 476" fill="none" stroke="' + C.fur + '" stroke-width="18" stroke-linecap="round"/>' +
      '<path d="M 104 250 Q 112 300 108 370" fill="none" stroke="#a5132a" stroke-width="3" opacity=".6"/>';
    return panel + "<g " + MIRROR + ">" + panel + "</g>";
  }

  function bowTie() {
    return '<path d="M 200 214 L 174 200 L 174 228 Z" fill="' + C.red + '" stroke="' + C.redLine + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M 200 214 L 226 200 L 226 228 Z" fill="' + C.red + '" stroke="' + C.redLine + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="200" cy="214" r="7" fill="' + C.gold + '"/>';
  }

  function head(stage) {
    var s = "";
    s += '<rect x="174" y="180" width="52" height="34" rx="10" fill="url(#skinV)" stroke="' + C.skinLine + '" stroke-width="3"/>';
    s += '<circle cx="124" cy="140" r="17" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
    s += '<circle cx="276" cy="140" r="17" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
    s += '<circle cx="200" cy="128" r="80" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
    // 瀏海
    s += '<path d="M 128 100 Q 146 132 166 106 Q 184 134 202 106 Q 220 134 238 106 Q 256 132 272 100 Z" fill="' + C.hair + '"/>';

    // 眉毛
    var browL, browR;
    if (stage === 1) { browL = "M 152 116 Q 166 110 180 120"; browR = "M 220 120 Q 234 110 248 116"; }
    else if (stage === 3) { browL = "M 150 120 Q 166 108 182 116"; browR = "M 218 112 Q 234 104 250 112"; }
    else { browL = "M 152 118 Q 166 110 180 116"; browR = "M 220 116 Q 234 110 248 118"; }
    s += '<path d="' + browL + '" fill="none" stroke="' + C.hair + '" stroke-width="6" stroke-linecap="round"/>';
    s += '<path d="' + browR + '" fill="none" stroke="' + C.hair + '" stroke-width="6" stroke-linecap="round"/>';

    // 眼睛
    var openEye = function (x) {
      return '<g class="blink"><ellipse cx="' + x + '" cy="142" rx="9" ry="12" fill="' + C.eye + '"/><circle cx="' + (x + 3) + '" cy="137" r="3.5" fill="#fff"/></g>';
    };
    if (stage === 1) {
      s += '<path d="M 160 142 Q 172 152 184 142" fill="none" stroke="' + C.eye + '" stroke-width="5" stroke-linecap="round"/>';
      s += '<path d="M 216 142 Q 228 152 240 142" fill="none" stroke="' + C.eye + '" stroke-width="5" stroke-linecap="round"/>';
    } else if (stage === 3) {
      s += openEye(172);
      s += '<path d="M 216 144 Q 228 132 240 144" fill="none" stroke="' + C.eye + '" stroke-width="5" stroke-linecap="round"/>';
    } else if (stage === 4) {
      s += heart(172, 140, 13, C.heart);
      s += heart(228, 140, 13, C.heart);
    } else {
      s += openEye(172) + openEye(228);
    }

    // 臉紅
    var bo = { 1: 0.8, 2: 0.55, 3: 0.4, 4: 0.75 }[stage];
    s += '<ellipse cx="150" cy="166" rx="16" ry="9" fill="' + C.blush + '" opacity="' + bo + '"/>';
    s += '<ellipse cx="250" cy="166" rx="16" ry="9" fill="' + C.blush + '" opacity="' + bo + '"/>';
    if (stage === 1) {
      var lines = "";
      [[140, 160], [149, 160], [158, 160], [240, 160], [249, 160], [258, 160]].forEach(function (p) {
        lines += '<path d="M ' + p[0] + " " + (p[1] + 11) + " L " + (p[0] + 5) + " " + p[1] + '" stroke="#e0485e" stroke-width="2.5" stroke-linecap="round"/>';
      });
      s += lines;
    }

    // 鼻子
    s += '<path d="M 199 150 Q 194 159 201 162" fill="none" stroke="' + C.skinShade + '" stroke-width="3" stroke-linecap="round"/>';

    // 嘴巴
    if (stage === 1) {
      s += '<path d="M 184 178 Q 192 171 200 178 Q 208 185 216 178" fill="none" stroke="' + C.mouth + '" stroke-width="4" stroke-linecap="round"/>';
      // 汗滴
      s += '<path class="drop" d="M 266 96 Q 256 112 262 118 Q 270 122 274 114 Q 276 106 266 96 Z" fill="#8fd3ff" stroke="#4aa6d8" stroke-width="2"/>';
    } else if (stage === 2) {
      s += '<path d="M 182 172 Q 200 190 218 172" fill="none" stroke="' + C.mouth + '" stroke-width="4.5" stroke-linecap="round"/>';
    } else if (stage === 3) {
      s += '<path d="M 178 168 Q 200 200 222 168 Z" fill="' + C.mouth + '"/>';
      s += '<path d="M 181 169 L 219 169 Q 217 177 200 178 Q 183 177 181 169 Z" fill="#fff"/>';
      s += star(256, 128, 10, "spark", 0.2);
    } else {
      s += '<path d="M 182 168 Q 200 202 218 168 Z" fill="' + C.mouth + '"/>';
      s += '<ellipse cx="200" cy="186" rx="9" ry="6" fill="#ff8fa3"/>';
    }

    // 聖誕帽
    var hat = '<path d="M 120 92 C 124 40 170 8 226 10 C 280 12 318 50 342 104 L 326 112 C 312 82 292 64 270 58 C 276 70 280 80 282 92 Z" fill="url(#redG)" stroke="' + C.redLine + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="342" cy="110" r="18" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="2"/>' +
      '<rect x="110" y="76" width="180" height="30" rx="15" fill="' + C.fur + '" stroke="' + C.furLine + '" stroke-width="2"/>';
    var tilt = stage === 1 ? -9 : stage === 3 ? 6 : 0;
    s += '<g transform="rotate(' + tilt + ' 200 92)">' + hat + "</g>";
    return s;
  }

  function giftBox(x, y) {
    return '<g transform="translate(' + x + " " + y + ') rotate(-8)">' +
      '<rect x="-30" y="-26" width="60" height="52" rx="6" fill="#2e9e5b" stroke="#1d6b3c" stroke-width="3"/>' +
      '<rect x="-7" y="-26" width="14" height="52" fill="' + C.gold + '"/>' +
      '<rect x="-30" y="-6" width="60" height="12" fill="' + C.gold + '"/>' +
      '<path d="M 0 -26 Q -22 -46 -18 -28 Q -12 -22 0 -26 Q 12 -22 18 -28 Q 22 -46 0 -26 Z" fill="' + C.gold + '" stroke="#c99a1e" stroke-width="2"/>' +
      "</g>";
  }

  function build(stage) {
    stage = Math.max(1, Math.min(4, stage | 0));
    var glowOp = { 1: 0.35, 2: 0.5, 3: 0.8, 4: 0.85 }[stage];
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 400 560">';
    s += defs(stage);
    s += '<circle cx="200" cy="300" r="200" fill="url(#glow)" opacity="' + glowOp + '"/>';

    var sleeve = stage <= 2;
    var L0 = [92, 250], R0 = [308, 250];
    // 左手
    if (stage === 4) s += arm(L0, [22, 236], [44, 152], false);             // 舉愛心
    else s += arm(L0, [40, 330], [58, 440], sleeve);
    // 右手（依階段不同姿勢）
    if (stage === 1) s += arm(R0, [368, 230], [304, 156], sleeve);           // 害羞抓頭
    else if (stage === 2) s += arm(R0, [360, 330], [342, 440], sleeve);      // 自然放下
    else if (stage === 3) {                                                  // 秀二頭肌
      s += arm(R0, [378, 246], [366, 170], false);
      s += '<ellipse cx="352" cy="224" rx="22" ry="17" fill="#f6c39c" stroke="' + C.skinShade + '" stroke-width="3"/>';
    } else s += arm(R0, [360, 330], [342, 440], false);                      // 拿禮物

    s += torsoSkin(stage);
    s += pants();
    if (stage === 1) s += fullJacket();
    else if (stage === 2) s += halfJacket();
    else s += bowTie();

    if (stage === 3) {
      s += star(124, 330, 12, "spark", 0) + star(276, 360, 14, "spark", 0.5) + star(200, 300, 9, "spark", 1.0) +
        star(150, 430, 10, "spark", 0.8) + star(254, 420, 11, "spark", 0.3) + star(86, 260, 9, "spark", 1.2);
    }

    s += head(stage);

    if (stage === 1) {
      // 右手要蓋在頭的旁邊（抓頭）
      s += '<circle cx="304" cy="156" r="25" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
    }
    if (stage === 4) {
      s += '<g class="bob">' + heart(48, 96, 34, C.heart, 'stroke="#c0124a" stroke-width="3"') +
        '<ellipse cx="34" cy="82" rx="9" ry="6" fill="#fff" opacity=".7"/></g>';
      s += '<circle cx="44" cy="152" r="25" fill="url(#skin)" stroke="' + C.skinLine + '" stroke-width="4"/>';
      s += giftBox(340, 436);
      s += '<g class="flo" style="animation-delay:0s">' + heart(90, 230, 10, "#ff6b8e") + "</g>";
      s += '<g class="flo" style="animation-delay:1s">' + heart(312, 330, 12, "#ff6b8e") + "</g>";
      s += '<g class="flo" style="animation-delay:2s">' + heart(150, 60, 9, "#ff9fb6") + "</g>";
      s += '<g class="flo" style="animation-delay:1.5s">' + heart(330, 200, 8, "#ff9fb6") + "</g>";
    }
    s += "</svg>";
    return s;
  }

  function dataUrl(stage) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(build(stage));
  }

  window.HeroArt = { build: build, dataUrl: dataUrl, width: 400, height: 560 };
})();

/* 首页的画：「从一画起」的字形，以及「一」穿过的几个知识库场景。
 * kb.html 列表里的小图是同一幅画，由 style.css 的 .thumb 裁出一角。
 *
 * 约定（加新场景时照做，线就能接上）：
 * - 每个场景的 viewBox 都是 0 0 285 540，左侧字形是 0 0 300 540，所以并排时比例一致。
 * - 主线粗 12，从左边缘进、右边缘出。进线高度 = 左邻居的出线高度：
 *   字形 192 → llm 424.7 → cs 150 → economic 400 → computer 400。
 * - 主线用 ln() 画，首次加载时会沿着线依次画出来。
 * - 颜色全部写成 CSS 变量，浅色和深色两套值在 style.css 里。
 */
(function () {
  var isEn = document.documentElement.lang === 'en';

  /* 主线：pathLength 归一，方便用 CSS 画出来 */
  function ln(d, stroke, width) {
    return '<path class="ln" pathLength="1" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" d="' + d + '"/>';
  }

  function scene(id, body, line) {
    return '<svg class="art" viewBox="0 0 285 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      '<clipPath id="' + id + '-box"><path d="M0 0H286V546H0Z"/></clipPath>' +
      '<g clip-path="url(#' + id + '-box)">' + body + '</g>' + line + '</svg>';
  }

  /* ---------- 字形：从 一 画 起。与主线同一支笔 ---------- */
  var word =
    '<svg class="word" viewBox="0 0 300 540" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="currentColor" stroke-width="9.52" stroke-linejoin="miter">' +
    '<g transform="translate(40 18) scale(1.26)">' +
    '<path d="M30 5C30 38 24 66 3 91"/><path d="M29 47C32 58 37 67 46 76"/>' +
    '<path d="M70 5C70 40 63 68 41 94"/><path d="M69 40C73 63 82 80 99 91"/></g>' +
    '<g transform="translate(40 240) scale(1.26)">' +
    '<path d="M4 9H96"/><path d="M28 29H72V73H28Z"/><path d="M50 29V73"/><path d="M28 51H72"/><path d="M8.6 30V93H91.4V30"/></g>' +
    '<g transform="translate(40 393) scale(1.26)">' +
    '<path d="M8 20H47"/><path d="M3 41H52"/><path d="M27.6 3V86"/><path d="M27.6 62H48"/>' +
    '<path d="M12.5 55C12.5 72 9 84 1 95"/><path d="M11 74C20 88 34 93 54 93H99"/>' +
    '<path d="M57 14H90V43H61.6V64Q61.6 75 72 75H84Q94.4 75 94.4 65V60"/></g></g>' +
    // 宽屏时「一」接进第一个场景；窄屏时字形独占一行，「一」画到屏幕右边
    '<g class="wide">' + ln('M40 192H302', 'currentColor', 12) + '</g><g class="narrow">' + ln('M40 192H1240', 'currentColor', 12) + '</g></svg>';

  /* ---------- learn-llm：山脊就是真实的训练损失曲线 ---------- */
  // 数据来自 learn-llm/data/run.js（3000 步，横轴为步数的对数刻度，纵轴为 train loss）
  var ridge = 'L6.3 192.4L11.8 193.3L21.2 195.8L29.1 198.3L35.8 200.2L41.7 201.9L46.9 203.8L53.8 207L61.7 211.7L68.4 216.6L75.7 223.3L80.7 229.3L88.5 240.1L96.9 253.4L105.5 267.8L114.5 280.9L123.1 293.9L132.4 309.1L141.8 326.3L151 346L160.6 369.6L170.1 391.5L179.7 408.9L189.3 417.2L198.9 421.4L208.7 422.8L218.4 421.6L228.1 424.2L237.8 424L247.6 424L257.4 424.2L267.1 424.6L276.9 424.6L287 424.7';

  function hill(cx, top, half, base) {
    var H = base - top, a = cx - half, b = cx + half;
    var up = 'C' + (a + half * .4) + ' ' + (base - H * .16) + ' ' + (cx - half * .52) + ' ' + (top + H * .03) + ' ' + cx + ' ' + top;
    var down = 'C' + (cx + half * .42) + ' ' + (top + H * .01) + ' ' + (cx + half * .5) + ' ' + (base - H * .3) + ' ' + b + ' ' + base;
    var edge = 'M' + a + ' ' + base + up + down;
    var folds = [-.34, -.06, .24].map(function (k, i) {
      var x = cx + half * k, y = top + H * (.13 + Math.abs(k) * .5);
      return 'M' + x + ' ' + y + 'q' + (k * half * .5) + ' ' + H * .2 + ' ' + (k * half * .7) + ' ' + H * (.5 - i * .06);
    }).join('');
    return '<path d="' + edge + 'Z" fill="url(#llm-peak)"/>' +
      '<path d="M' + cx + ' ' + top + down + 'H' + (cx + half * .2) + 'C' + (cx + half * .28) + ' ' + (base - H * .45) + ' ' + (cx + half * .04) + ' ' + (top + H * .3) + ' ' + cx + ' ' + top + 'Z" fill="var(--h-shade)" opacity=".3"/>' +
      '<path d="' + folds + '" fill="none" stroke="var(--h-shade)" stroke-width="1.3" opacity=".5"/>' +
      '<path d="' + edge + '" fill="none" stroke="var(--h-gold)" stroke-width="1.5" opacity=".85"/>';
  }

  function pine(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0Q3-13-1-26" fill="none" stroke="var(--h-ink)" stroke-width="2.4"/>' +
      '<g fill="var(--h-pine)"><ellipse cx="-8" cy="-17" rx="9" ry="4"/><ellipse cx="7" cy="-21" rx="9" ry="4"/><ellipse cx="-1" cy="-28" rx="9" ry="4.4"/></g></g>';
  }

  // 旅人：和 learn-llm 首页里走下山脊的是同一位
  var traveler = '<g transform="translate(97 249) scale(1.28)"><path d="M13-31L15 1" stroke="#2a1c12" stroke-width="2" stroke-linecap="round"/><path d="M-5-22C-11-14-12-6-11 0H10C11-8 9-16 5-22Z" fill="#cf3520" stroke="#fff6e0" stroke-width="1.6"/><path d="M3-18C7-15 10-14 14-15V-11C9-10 5-11 2-13Z" fill="#a92515"/><path d="M-11 0H-3L-4-20C-9-14-12-6-11 0Z" fill="#a92515"/><circle cx="1" cy="-25" r="5" fill="#f4d6b4"/><path d="M-12-26Q1-41 14-26Q1-30-12-26Z" fill="#7d4a1f" stroke="#fff6e0" stroke-width="1.2"/></g>';

  var llm = scene('llm',
    '<linearGradient id="llm-sky" x2="0" y2="1"><stop style="stop-color:var(--h-sky1)"/><stop offset=".8" style="stop-color:var(--h-sky2)"/></linearGradient>' +
    '<linearGradient id="llm-body" gradientUnits="userSpaceOnUse" x2="0" y1="190" y2="541"><stop style="stop-color:var(--h-top)"/><stop offset=".55" style="stop-color:var(--h-mid)"/><stop offset="1" style="stop-color:var(--h-foot)"/></linearGradient>' +
    '<linearGradient id="llm-peak" x2="0" y2="1"><stop style="stop-color:var(--h-top)"/><stop offset=".34" style="stop-color:var(--h-up)"/><stop offset=".64" style="stop-color:var(--h-mid)"/><stop offset="1" style="stop-color:var(--h-foot)"/></linearGradient>' +
    '<linearGradient id="llm-far" x2="0" y2="1"><stop style="stop-color:var(--h-far)"/><stop offset="1" style="stop-color:var(--h-far);stop-opacity:0"/></linearGradient>' +
    '<linearGradient id="llm-mist" x2="0" y2="1"><stop style="stop-color:var(--h-foot);stop-opacity:0"/><stop offset=".94" style="stop-color:var(--h-foot)"/></linearGradient>' +
    '<clipPath id="llm-cut"><path d="M-1 192' + ridge + 'V546H-1Z"/></clipPath>' +
    '<rect x="-1" width="287" height="546" fill="url(#llm-sky)"/>' +
    '<circle cx="206" cy="116" r="37" fill="var(--h-sun)"/>' +
    '<g fill="url(#llm-far)"><path d="M96 440C120 400 128 296 156 292C186 290 196 372 232 440Z"/><path d="M176 440C196 398 212 262 240 258C272 256 278 348 320 440Z"/><path d="M150 440C170 420 184 356 204 354C228 354 236 408 262 440Z"/></g>' +
    '<g fill="none" stroke="var(--h-ink)" stroke-width="2" opacity=".75"><path d="M134 176q5-5 8 0q4-5 9-1"/><path d="M154 188q5-5 8 0q4-5 9-1"/><path d="M118 192q4-4 7 0q3-4 7-1"/></g>' +
    '<g clip-path="url(#llm-cut)"><rect x="-1" y="180" width="287" height="366" fill="url(#llm-body)"/>' +
    hill(30, 216, 58, 470) + hill(88, 262, 44, 480) + hill(0, 306, 50, 520) + hill(56, 330, 46, 530) + hill(122, 338, 42, 520) +
    hill(100, 404, 50, 552) + hill(160, 420, 40, 552) + hill(22, 420, 52, 560) + hill(212, 442, 44, 556) + hill(266, 436, 48, 556) +
    hill(66, 468, 48, 566) + hill(140, 480, 48, 566) + hill(236, 486, 52, 566) +
    '<rect x="-1" y="430" width="287" height="116" fill="url(#llm-mist)"/></g>' + pine(40, 203, .95) + pine(146, 337, .85) + pine(236, 424, .8),
    ln('M-2 192' + ridge, 'var(--h-ink)', 12) + ln('M-2 192' + ridge, 'var(--h-path)', 5) + '<g class="on">' + traveler + '</g>');

  /* ---------- learn-cs：地铁线 ---------- */
  function stop(x, y, big) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + (big ? 13 : 9) + '" fill="var(--c-hole)" stroke="var(--c-ink)" stroke-width="' + (big ? 5 : 4) + '"/>' +
      (big ? '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="var(--c-ink)"/>' : '');
  }

  function train(color, path, dur, from) {
    return '<g><rect x="-23" y="-8.5" width="46" height="17" rx="8.5" fill="var(--c-hole)" stroke="var(--c-ink)" stroke-width="3.5"/><g fill="' + color + '"><circle cx="-12" r="3"/><circle cx="-4" r="3"/><circle cx="4" r="3"/><circle cx="12" r="3"/></g>' +
      '<animateMotion dur="' + dur + 's" begin="-' + from + 's" repeatCount="indefinite" rotate="auto" path="' + path + '"/></g>';
  }

  var metro = 'M-2 424.7H50L98 376.7V236L184 150H287';
  var red = 'M-30 72H107L226 191V571';
  var cs = scene('cs',
    '<rect x="-1" width="287" height="546" fill="var(--c-bg)"/>' +
    '<g fill="none" stroke-width="12"><path stroke="var(--c-S)" d="M-30 508H121L173 456H315"/><path stroke="var(--c-O)" d="M-30 300H146L190 344H315"/><path stroke="var(--c-B)" d="' + red + '"/></g>' +
    train('var(--c-B)', red, 17, 11) +
    stop(52, 72) + stop(40, 300) + stop(226, 256) + stop(268, 344) + stop(226, 344, 1) + stop(46, 508) + stop(226, 456, 1) + stop(226, 520) + stop(270, 456),
    ln(metro, 'var(--c-N)', 12) + '<g class="on">' + train('var(--c-N)', 'M-30 424.7H50L98 376.7V236L184 150H315', 13, 6.4) +
    stop(24, 424.7) + stop(98, 300, 1) + stop(184, 150, 1) + stop(250, 150) + '</g>');

  /* ---------- learn-economic：水管与水箱 ---------- */
  var pipeIn = 'M0 150H58Q88 150 88 180V312';
  var pipeOut = 'M214 400H285';
  function pipe(d) {
    return ln(d, 'var(--e-ink)', 31) + ln(d, 'var(--e-water)', 22) + '<path class="flow on" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-dasharray=".1 15" d="' + d + '"/>';
  }
  function flange(x, y, vertical) {
    return vertical ? '<rect x="' + (x - 23) + '" y="' + y + '" width="46" height="9" fill="var(--e-ink)"/>' : '<rect x="' + x + '" y="' + (y - 23) + '" width="9" height="46" fill="var(--e-ink)"/>';
  }
  var ticks = [-120, -90, -60, -30, 0, 30, 60, 90, 120].map(function (a) {
    return '<path d="M0-40V-33" transform="rotate(' + a + ')"/>';
  }).join('');

  // 方孔钱沉在水底：水就是钱
  function coin(x, y, r, a) {
    var h = r * .36;
    return '<path transform="translate(' + x + ' ' + y + ') rotate(' + a + ')" fill="var(--e-deep)" fill-rule="evenodd" d="M' + -r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + r + ' 0A' + r + ' ' + r + ' 0 1 1 ' + -r + ' 0ZM' + -h + ' ' + -h + 'V' + h + 'H' + h + 'V' + -h + 'Z"/>';
  }

  var economic = scene('eco',
    '<rect x="-1" width="287" height="546" fill="var(--e-bg)"/>' +
    '<path d="M197 160V344" stroke="var(--e-ink)" stroke-width="6"/>' +
    '<g class="bob"><circle cx="197" cy="344" r="14" fill="var(--e-face)" stroke="var(--e-ink)" stroke-width="5"/></g>' +
    '<g transform="translate(197 118)" stroke="var(--e-ink)"><circle r="50" fill="var(--e-face)" stroke-width="6"/><g stroke-width="4">' + ticks + '</g><g class="needle"><path d="M0 10V-28" stroke="var(--e-water)" stroke-width="6"/></g><circle r="6.5" fill="var(--e-ink)" stroke="none"/></g>' +
    '<path class="wave slow" fill="var(--e-foam)" d="M-143 340q35.6-15 71.25 0t71.25 0t71.25 0t71.25 0t71.25 0t71.25 0V546H-143Z"/>' +
    '<path d="M88 316V380" stroke="var(--e-water)" stroke-width="20"/>' +
    '<path class="wave" fill="var(--e-water)" d="M-143 354q35.6 13 71.25 0t71.25 0t71.25 0t71.25 0t71.25 0t71.25 0V546H-143Z"/>' +
    coin(58, 486, 30, 12) + coin(132, 446, 21, -20) + coin(150, 509, 25, 32) + coin(236, 487, 34, -8),
    '<g class="on">' + flange(0, 150) + '</g>' + pipe(pipeIn) +
    '<g class="on">' + flange(88, 308, 1) +
    '<path d="M88 230H124" stroke="var(--e-ink)" stroke-width="6"/><path d="M66 206H110L66 254H110Z" fill="var(--e-face)" stroke="var(--e-ink)" stroke-width="5" stroke-linejoin="round"/>' +
    '<g fill="none" stroke="var(--e-ink)" stroke-width="5"><circle cx="141" cy="230" r="17" fill="var(--e-face)"/><path d="M124 230H158M141 213V247"/></g></g>' +
    pipe(pipeOut) + '<g class="on">' + flange(210, 400) + flange(276, 400) + '</g>');

  /* ---------- learn-computer：时钟的一拍，就是一块屏幕 ---------- */
  var pulse = 'M-2 400H34Q46 400 46 388V262Q46 248 60 248H225Q239 248 239 262V388Q239 400 251 400H287';
  var grid = '', pins = '', keys = '', i, j;
  for (i = 1; i < 12; i++) grid += 'M' + (i * 24 - 1.5) + ' 0V546';
  for (i = 1; i < 23; i++) grid += 'M0 ' + i * 24 + 'H285';
  for (i = 0; i < 5; i++) pins += 'M' + (112 + i * 15) + ' 52V66M' + (112 + i * 15) + ' 146V160M88 ' + (76 + i * 15) + 'H102M182 ' + (76 + i * 15) + 'H196';
  for (j = 0; j < 3; j++) for (i = 0; i < 11; i++) {
    var l = 49 - j * 8, r = 236 + j * 8, w = (r - l) / 11;
    keys += '<rect x="' + (l + i * w + 2).toFixed(1) + '" y="' + (425 + j * 15) + '" width="' + (w - 4).toFixed(1) + '" height="9" rx="2.5"/>';
  }

  var computer = scene('pc',
    '<rect x="-1" width="287" height="546" fill="var(--p-bg)"/><path d="' + grid + '" stroke="#94a3b8" stroke-width="1" opacity=".09"/>' +
    '<g fill="none" stroke-width="3.5"><path stroke="var(--p-violet)" d="M112 160V184L88 208V246"/><path stroke="var(--p-amber)" d="M142 160V246"/><path stroke="var(--p-green)" d="M172 160V184L196 208V246"/></g>' +
    '<g class="flow" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 30"><path d="M112 160V184L88 208V246"/><path d="M142 160V246"/><path d="M172 160V184L196 208V246"/></g>' +
    '<path d="' + pins + '" stroke="var(--p-amber)" stroke-width="5"/>' +
    '<rect x="102" y="66" width="80" height="80" rx="9" fill="var(--p-card)" stroke="var(--p-amber)" stroke-width="5"/><rect class="core" x="122" y="86" width="40" height="40" rx="4" fill="var(--p-amber)"/>' +
    '<path d="M46 400V262Q46 248 60 248H225Q239 248 239 262V400Z" fill="var(--p-card)"/>' +
    '<g fill="none" stroke-width="7" stroke-linecap="round"><path stroke="var(--p-line)" d="M70 280H112"/><path stroke="var(--p-green)" d="M82 299H134"/><path stroke="var(--p-violet)" d="M82 318H118"/><path stroke="var(--p-amber)" d="M70 337H100"/></g>' +
    '<clipPath id="pc-screen"><path d="M52 254H233V394H52Z"/></clipPath><g clip-path="url(#pc-screen)"><path class="clock" fill="none" stroke="var(--p-amber)" stroke-width="4" d="M10 380H28V362H46V380H64V362H82V380H100V362H118V380H136V362H154V380H172V362H190V380H208V362H226V380H244V362H262"/></g>' +
    '<g fill="var(--p-violet)"><rect x="156" y="302" width="11" height="38"/><rect x="172" y="284" width="11" height="56"/><rect x="188" y="312" width="11" height="28"/><rect x="204" y="274" width="11" height="66"/></g>' +
    '<path d="M46 414H239L268 486Q270 492 263 492H22Q15 492 17 486Z" fill="var(--p-card)" stroke="var(--p-line)" stroke-width="3.5" stroke-linejoin="round" opacity=".95"/><g fill="var(--p-line)" opacity=".6">' + keys + '</g><rect x="112" y="473" width="61" height="11" rx="3" fill="none" stroke="var(--p-line)" stroke-width="2.5" opacity=".7"/>',
    ln(pulse, 'var(--p-line)', 12) + '<g class="on"><circle r="6" fill="#fff"><animateMotion dur="5s" repeatCount="indefinite" path="' + pulse + '"/></circle></g>');

  /* ---------- Blog：Meta-Harness 的外循环，圆就坐在同一条线上 ---------- */
  var t = isEn ? ['read history', 'propose', 'evaluate', 'archive', 'outer loop'] : ['读历史', '提候选', '跑评测', '写回去', '外循环'];
  var ring = 'M292 294A116 116 0 0 0 292 62A116 116 0 0 0 292 294';
  var loop = '<svg class="loop" viewBox="0 0 585 300" role="img" aria-label="' + (isEn ? 'The Meta-Harness outer loop: read history, propose, evaluate, archive, repeat' : 'Meta-Harness 的外循环：读历史、提候选、跑评测、写回去，再来一圈') + '">' +
    ln(ring, 'currentColor', 12) +
    '<g fill="var(--bg)" stroke="currentColor" stroke-width="5"><circle cx="408" cy="178" r="11"/><circle cx="292" cy="62" r="11"/><circle cx="176" cy="178" r="11"/><circle cx="292" cy="294" r="11"/></g>' +
    '<circle r="10" fill="var(--hot)"><animateMotion dur="7s" repeatCount="indefinite" path="' + ring + '"/></circle>' +
    '<g fill="currentColor" font-size="19" font-weight="600"><text x="292" y="262" text-anchor="middle">' + t[0] + '</text><text x="430" y="185">' + t[1] + '</text><text x="292" y="36" text-anchor="middle">' + t[2] + '</text><text x="154" y="185" text-anchor="end">' + t[3] + '</text>' +
    '<text x="292" y="185" text-anchor="middle" fill="var(--soft-ink)" font-weight="500">' + t[4] + '</text></g></svg>';

  var art = { word: word, llm: llm, cs: cs, economic: economic, computer: computer, loop: loop };
  document.querySelectorAll('[data-art]').forEach(function (el) {
    el.insertAdjacentHTML('afterbegin', art[el.dataset.art] || '');
  });

  // 系统要求减少动态效果时，停住 SVG 里的列车、水滴和光点
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-art] > svg').forEach(function (svg) { svg.setCurrentTime(1.4); svg.pauseAnimations(); });
  }
})();

/* 首页的画：「从一画起」的字形，「一」穿过的四个知识库场景，还有 Blog 里每篇文章的画。
 * kb.html 列表里的小图是同一幅画，由 style.css 的 .thumb 裁出一角。后四个知识库的画只用在列表里。
 *
 * 约定（加新场景时照做，线就能接上）：
 * - 每个场景的 viewBox 都是 0 0 285 540，左侧字形是 0 0 300 540，所以并排时比例一致。
 * - 主线粗 12，从左边缘进、右边缘出。进线高度 = 左邻居的出线高度：
 *   字形 192 → llm 424.7 → cs 150 → economic 400 → computer 400。
 *   只用在列表里的几幅也照这个画法：energy 400 → algo 170 → embodied 424 → capital 362。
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

  // 把参数方程 p(t) = [x, y] 画成平滑曲线，分 n 段
  function plot(p, from, to, n) {
    var h = (to - from) / n, d = 'M' + p(from).join(' ');
    for (var i = 0; i < n; i++) {
      var t = from + i * h, a = p(t), b = p(t + h), a1 = p(t + h / 100), b1 = p(t + h * .99), k = 100 / 3;
      d += 'C' + [a[0] + (a1[0] - a[0]) * k, a[1] + (a1[1] - a[1]) * k, b[0] + (b1[0] - b[0]) * k, b[1] + (b1[1] - b[1]) * k, b[0], b[1]].map(function (v) { return v.toFixed(1); }).join(' ');
    }
    return d;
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

  /* ---------- learn-energy：一小时一条天色，线是晴天的光伏出力曲线 ---------- */
  function energy() {
    // 天色和曲线都取自 learn-energy：js/core/scene.js 的 SKY，js/models.js 的 pv。每行是时刻，天顶、中段、地平线的颜色
    var SKY = [[4.2, '10163a', '232658', '4a3f74'], [5.4, '26306a', '6a4f8c', 'e08a78'], [7.5, '6fa9dc', 'b5d6ea', 'ffe3b0'], [10, '86c5ee', 'b4dcf3', 'e2f3f8'],
      [13, '7cbfee', 'abd8f3', 'dff1f7'], [16, '86c0e6', 'bddcea', 'fbeccb'], [17.6, '6a93c8', 'e3b8a0', 'ffcf7d'], [18.6, '34407f', 'b5668a', 'ff9a58'],
      [19.6, '1e2559', '5b3b7a', 'd7646a'], [20.6, '141a45', '2c2c63', '6a4478'], [22, '0c1134', '191e4a', '31306a'], [24, '0b1030', '161b45', '272b5e']];

    function mix(a, b, k) {
      return '#' + [0, 2, 4].map(function (i) {
        var x = parseInt(a.substr(i, 2), 16), y = parseInt(b.substr(i, 2), 16);
        return (256 + Math.round(x + (y - x) * k)).toString(16).slice(1);
      }).join('');
    }
    function sun(h) { return Math.max(0, Math.sin(Math.PI * (h - 6) / 12.5)); }
    function hourX(h) { return -7.5 + (h - 4) * 15; }
    function output(h) { return [hourX(h), 400 - 292 * Math.pow(sun(h), 1.3)]; }

    // 从凌晨四点到半夜，天和地都切成二十条
    var defs = '', hours = '';
    for (var i = 0; i < 20; i++) {
      var h = 4.5 + i, s = 1, x = hourX(4 + i);
      while (SKY[s][0] < h) s++;
      var a = SKY[s - 1], b = SKY[s], k = (h - a[0]) / (b[0] - a[0]);
      defs += '<linearGradient id="en-' + i + '" x2="0" y2="1"><stop stop-color="' + mix(a[1], b[1], k) + '"/><stop offset=".55" stop-color="' + mix(a[2], b[2], k) + '"/><stop offset="1" stop-color="' + mix(a[3], b[3], k) + '"/></linearGradient>';
      hours += '<path fill="url(#en-' + i + ')" d="M' + x + ' 0h15.4V400H' + x + 'Z"/>' +
        '<path fill="' + mix('12163a', 'a7b872', Math.min(1, .16 + sun(h) * 1.15)) + '" d="M' + x + ' 400h15.4V546H' + x + 'Z"/>';
    }

    function panel(x, y, z) {
      var L = 124 * z, H = 27 * z, S = 17 * z, cells = '';
      var edge = 'M' + x + ' ' + y + 'h' + L + 'l' + S + ' ' + -H + 'h' + -L + 'Z';
      for (var n = 1; n < 8; n++) cells += 'M' + (x + L * n / 8) + ' ' + y + 'l' + S + ' ' + -H;
      cells += 'M' + (x + S / 2) + ' ' + (y - H / 2) + 'h' + L;
      return '<path d="M' + (x + L * .2) + ' ' + y + 'v8M' + (x + L * .8) + ' ' + y + 'v8" stroke="#59616b" stroke-width="3"/><path d="' + edge + '" fill="url(#en-pv)"/>' +
        '<path d="' + cells + '" stroke="#c5d6ee" stroke-width="1" opacity=".6"/><path d="' + edge + '" fill="none" stroke="#dfe5ea" stroke-width="1.8" stroke-linejoin="round"/>';
    }

    function house(x, w, H, flat) {
      var y = 396 - H, windows = '';
      for (var r = y + 5; r < 386; r += 10) windows += '<path d="M' + (x + w * .16) + ' ' + r + 'h' + w * .26 + 'v5.5h' + -w * .26 + 'zM' + (x + w * .58) + ' ' + r + 'h' + w * .26 + 'v5.5h' + -w * .26 + 'z"/>';
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + H + '" fill="#7d7488"/><g fill="#ffd76a">' + windows + '</g>' +
        (flat ? '<rect x="' + (x - 1) + '" y="' + (y - 3) + '" width="' + (w + 2) + '" height="4" fill="#565c78"/>' :
          '<path d="M' + (x - 3) + ' ' + (y + 1) + 'l' + (w / 2 + 3) + '-12l' + (w / 2 + 3) + ' 12Z" fill="#a4503f"/>');
    }

    function current(d, color, width) {
      return '<path class="flow on" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-dasharray=".1 15" d="' + d + '"/>';
    }
    function wire(d, color) {
      return '<path fill="none" stroke="' + color + '" stroke-width="3" opacity=".35" d="' + d + '"/>' + current(d, color, 6);
    }

    return scene('energy',
      defs + '<linearGradient id="en-pv"><stop offset=".42" stop-color="#24468c"/><stop offset=".56" stop-color="#8ab8ea"/><stop offset=".7" stop-color="#24468c"/></linearGradient>' +
      '<radialGradient id="en-glow"><stop offset=".25" stop-color="#ffe27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="en-dusk" x2="0" y2="1"><stop style="stop-color:var(--n-bg);stop-opacity:0"/><stop offset=".96" style="stop-color:var(--n-bg)"/></linearGradient>' +
      hours + '<rect x="-9" width="303" height="546" fill="#0b1030" style="opacity:var(--n-dim)"/>' +
      '<g fill="#fff"><circle cx="244" cy="40" r="1.6"/><circle cx="281" cy="52" r="1.3"/><circle cx="238" cy="118" r="1.3"/><circle cx="274" cy="156" r="1.7"/><circle cx="251" cy="206" r="1.2"/><circle cx="286" cy="226" r="1.3"/><circle cx="6" cy="44" r="1.4"/><circle cx="-2" cy="112" r="1.2"/><circle cx="11" cy="168" r="1.3"/></g>' +
      '<path d="M262 74a15 15 0 1 0 14 21a12.5 12.5 0 0 1-14-21Z" fill="#f4ecd2"/><circle cx="116" cy="108" r="88" fill="url(#en-glow)"/>' +
      house(224, 19, 20) + house(246, 13, 38, true) + house(262, 19, 22) +
      '<rect x="-9" y="400" width="303" height="146" fill="url(#en-dusk)"/>' + panel(31, 445, .76) + panel(20, 475, .88) + panel(9, 510, 1) +
      // 电池集装箱：电量条来回充放
      '<path d="M176 508h112" stroke="#0a0e26" stroke-width="5" opacity=".5"/><path d="M270 506l12-8v-50l-12 8Z" fill="#b9c0c2"/><path d="M172 456l12-8h98l-12 8Z" fill="#fff"/><path d="M172 456h98v50h-98Z" fill="#eef0ee"/><path d="M191.6 482v21M211.2 482v21M230.8 482v21M250.4 482v21" stroke="#c3cac9" stroke-width="1.5"/>' +
      '<rect x="181" y="463" width="80" height="15" rx="3.5" fill="#20343a"/><rect class="soc" x="183.5" y="465.5" width="75" height="10" rx="2" fill="#1fc7a4"/>' +
      wire('M74 516V529H222V508', '#ffc531') + wire('M253 447V406', '#2fe3b9'),
      ln('M-10 400H22.5' + plot(output, 6, 18.5, 14).replace(/^[^C]*/, '') + 'H295', 'var(--n-line)', 12) +
      // 白点从正午的太阳出发，往晚上流
      current(plot(output, 12.25, 18.5, 7) + 'H295', '#fff', 5) +
      '<circle class="on" cx="116" cy="108" r="30" fill="#ffd43b" stroke="#fff3cf" stroke-width="5"/>');
  }

  /* ---------- algo-flipbook：翻一页走一步，线就是这排柱子的轮廓 ---------- */
  function algo() {
    // 冒泡排序的六页，pair 是每页正在比较的两格里左边那格。翻到头停一会儿，再一页页翻回去
    var pages = ['315264', '135264', '132564', '132546', '123546', '123456'], pair = [0, 2, 4, 1, 3, 9];
    var play = [0, 1, 2, 3, 4, 5, 5, 5, 5, 4, 3, 2, 1];
    function flip(tag, at) {
      return '<' + tag + ' calcMode="discrete" dur="11.7s" repeatCount="indefinite" values="' + play.map(at).join(';') + '"/>';
    }
    // 每页横移到不同位置的一组图形
    function move(at, body) {
      return '<g transform="translate(' + at(0) + ')">' + flip('animateTransform attributeName="transform" type="translate"', at) + body + '</g>';
    }
    function top(v) { return (400 - v * 38.33).toFixed(1); }

    function bar(v) {
      var box = ' x="37" y="' + top(v) + '" width="30" height="' + (v * 38.33).toFixed(1) + '"';
      function lit(color, when) {
        return '<rect opacity="0" fill="' + color + '"' + box + '>' + flip('animate attributeName="opacity"', function (p) { return when(pages[p].indexOf(v) - pair[p], p) ? 1 : 0; }) + '</rect>';
      }
      return move(function (p) { return pages[p].indexOf(v) * 36 + ' 0'; },
        '<rect fill="var(--a-bar)"' + box + '/>' + lit('var(--a-now)', function (n) { return n === 0 || n === 1; }) + lit('var(--a-done)', function (n, p) { return p === 5; }) +
        '<text x="52" y="391" text-anchor="middle" font-size="18" font-weight="600" fill="#15211b">' + v + '</text>');
    }
    function pointer(n, color) {
      return move(function (p) { return (pair[p] + n) * 36 + ' 0'; }, '<path fill="' + color + '" d="M52 408l9 15h-18Z"/>');
    }

    // 线沿着柱顶走：纸外是粉笔的白，纸上是墨色
    function steps(p) {
      return 'M-2 400H34' + pages[p].split('').map(function (v, n) { return 'V' + top(v) + 'H' + (70 + n * 36); }).join('') + 'V170H287';
    }
    function skyline(color, clip) {
      return '<g clip-path="url(#' + clip + ')">' + ln(steps(0), color, 12).replace('/>', '>' + flip('animate attributeName="d"', steps) + '</path>') + '</g>';
    }

    var board = '', ruled = '', i;
    for (i = 1; i < 21; i++) board += 'M' + (i * 26 - 27) + ' 0V546M0 ' + i * 26 + 'H286';
    for (i = 1; i < 20; i++) ruled += 'M' + (18 + i * 18) + ' 112V470M18 ' + (112 + i * 18) + 'H267';
    var sheet = 'M18 112H267V426L223 470H18Z';

    return scene('algo',
      '<rect x="-1" width="287" height="546" fill="var(--a-bg)"/><path d="' + board + '" stroke="#fff" opacity=".06"/>' +
      '<g fill="var(--a-under)" stroke="var(--a-rule)" stroke-width="1.5"><path transform="rotate(-4 142 300)" d="M18 112H267V470H18Z"/><path transform="rotate(2.5 142 300)" d="M18 112H267V470H18Z"/></g>' +
      '<path d="' + sheet + '" fill="var(--a-page)"/><path d="' + ruled + '" stroke="var(--a-rule)" clip-path="url(#algo-in)" opacity=".7"/>' +
      '<path d="M34 401H250" stroke="var(--a-ink)" stroke-width="3"/>' + ['1', '2', '3', '4', '5', '6'].map(bar).join('') + pointer(0, 'var(--a-i)') + pointer(1, 'var(--a-j)') +
      // 卷起的页角，夹住这叠纸的长尾夹
      '<path d="M267 426Q243 434 225 428Q231 447 223 470Z" fill="var(--a-under)"/><path d="M267 426Q243 434 225 428Q234 438 223 470Z" opacity=".1"/>' +
      '<path d="M124 98C116 58 134 50 142 50S168 58 160 98" fill="none" stroke="#dbe5de" stroke-width="5"/><path d="M110 96H174L168 124H116Z" fill="#ffe250"/><path d="M110 96H174L172.7 102H111.3Z" opacity=".18"/>',
      '<clipPath id="algo-in"><path d="' + sheet + '"/></clipPath><clipPath id="algo-out"><path d="M-2 0H18V546H-2ZM267 0H287V546H267Z"/></clipPath>' +
      skyline('var(--a-chalk)', 'algo-out') + skyline('var(--a-ink)', 'algo-in'));
  }

  /* ---------- learn-embodied-ai：机械臂正在画这一笔 ---------- */
  function embodied() {
    function track(x) { var t = Math.min(1, Math.max(0, (x - 10) / 150)); return 170 + 254 * t * t * (3 - 2 * t); }

    // 笔尖沿着线来回走，一圈取 32 步，两节臂和手腕的角度由逆运动学反解。肩在 (214, 374)，笔斜握 26°
    var L1 = 160, L2 = 132, tool = 88, deg = 180 / Math.PI, tilt = 26 / deg, turn = [[], [], []];
    for (var i = 0; i <= 32; i++) {
      var tip = 86 - 40 * Math.cos(i / 16 * Math.PI), x = tip + tool * Math.sin(tilt) - 214, y = track(tip) - tool * Math.cos(tilt) - 374, r = Math.hypot(x, y);
      var a = Math.atan2(y, x) + Math.acos((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r)), b = Math.atan2(y - L1 * Math.sin(a), x - L1 * Math.cos(a));
      if (b > 0) b -= 2 * Math.PI; // 小臂会越过 ±180°，不接上的话会突然甩一整圈
      [a, b - a, tilt - b].forEach(function (v, n) { turn[n].push((v * deg).toFixed(2)); });
    }
    function joint(n, x, y, body) {
      return '<g transform="translate(' + x + ' ' + y + ')"><g transform="rotate(' + turn[n][0] + ')"><animateTransform attributeName="transform" type="rotate" dur="9s" repeatCount="indefinite" values="' + turn[n].join(';') + '"/>' + body + '</g></g>';
    }

    // 一节臂：两端是半径 r 和 q 的圆，边是它们的外公切线，下半边压暗
    function limb(L, r, q) {
      var c = (r - q) / L, s = Math.sqrt(1 - c * c), x1 = r * c, y1 = r * s, x2 = L + q * c, y2 = q * s;
      return '<path d="M' + x1 + ' ' + -y1 + 'L' + x2 + ' ' + -y2 + 'A' + q + ' ' + q + ' 0 0 1 ' + x2 + ' ' + y2 + 'L' + x1 + ' ' + y1 + 'A' + r + ' ' + r + ' 0 1 1 ' + x1 + ' ' + -y1 + 'Z" fill="var(--b-ink)" stroke="var(--b-bg)" stroke-width="3"/>' +
        '<path d="M' + -r * .2 + ' ' + r * .3 + 'L' + L + ' ' + q * .3 + 'L' + x2 + ' ' + y2 + 'L' + x1 + ' ' + y1 + 'Q' + -r * .1 + ' ' + r + ' ' + -r * .2 + ' ' + r * .3 + 'Z" fill="var(--b-shade)"/>' +
        '<path d="M' + L * .34 + ' ' + -r * .12 + 'H' + L * .74 + '" stroke="var(--b-bg)" stroke-width="5" stroke-linecap="round"/>' + bolt(r);
    }
    function bolt(r) { return '<circle r="' + r * .62 + '" fill="var(--b-bg)"/><circle r="' + r * .26 + '" fill="var(--b-ink)"/>'; }

    var hand = '<path d="M-10 0H10V16H22V24L17 40L11 58H-11L-17 40L-22 24V16H-10Z" fill="var(--b-bg)" stroke="var(--b-bg)" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M-6 28H6V72L0 87L-6 72Z" fill="#d1281b"/><path fill="var(--b-ink)" d="M-10 0H10V16H22V24H-22V16H-10ZM-3.6 78H3.6L0 88ZM-19 22H-10L-6 38V56H-11L-18 40ZM19 22L18 40L11 56H6V38L10 22Z"/><circle r="13" fill="var(--b-ink)"/>' + bolt(13);

    var tape = '';
    for (i = -1; i < 12; i++) tape += 'M' + i * 26 + ' 524l20-22h13l-20 22Z';

    return scene('embodied',
      '<rect x="-1" width="287" height="546" fill="var(--b-bg)"/><rect x="-1" y="502" width="287" height="22" fill="var(--b-ink)"/><path d="' + tape + '" fill="var(--b-bg)"/>' +
      '<g stroke="var(--b-ink)" stroke-width="3" stroke-linejoin="round"><path d="M22 460h40v40H22Z" fill="#fff"/><path d="M76 460h40v40H76Z" fill="#0a56c2"/></g><path d="M50 461.5h10.5v37H50ZM104 461.5h10.5v37H104Z" opacity=".2"/>',
      ln('M-2 170H10' + plot(function (x) { return [x, track(x)]; }, 10, 160, 6).replace(/^[^C]*/, '') + 'H287', 'var(--b-ink)', 12) +
      '<g class="on"><path d="M155 420L176 366H252L273 420Z" fill="var(--b-ink)"/><path d="M216 366H252L273 420H222Z" fill="var(--b-shade)"/>' +
      joint(0, 214, 374, limb(L1, 30, 21) + joint(1, L1, 0, limb(L2, 21, 13) + joint(2, L2, 0, hand))) + '</g>');
  }

  /* ---------- birth-of-capitalism：银币滚在复利曲线上 ---------- */
  function capital() {
    function grow(x) { return 424 - 8 * (Math.exp(.0076 * x) - 1); }

    // 钞票上的纽索纹：几圈相位错开的正弦
    function rosette(cx, cy, r, n, layers, inner) {
      var d = '', mid = r * (1 + inner) / 2, amp = r * (1 - inner), half = Math.PI / n;
      function at(rad, a) { return (cx + rad * Math.cos(a)).toFixed(1) + ' ' + (cy + rad * Math.sin(a)).toFixed(1); }
      for (var l = 0; l < layers; l++) {
        var a = l / layers * 2 * half;
        d += 'M' + at(mid, a);
        for (var m = 0; m < 2 * n; m++) d += 'Q' + at(mid + (m % 2 ? -amp : amp), a + (m + .5) * half) + ' ' + at(mid, a + (m + 1) * half);
      }
      return d;
    }

    // 线下面的刻度：一大格一百年，从 1200 年到 2000 年
    var waves = '', years = '', beads = '', i;
    for (i = 0; i < 62; i++) waves += 'M' + (-60 - i * 5 % 42) + ' ' + i * 9 + 'q21-10 42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0';
    for (i = 0; i <= 40; i++) years += 'M' + (i * 7.125).toFixed(1) + ' ' + (grow(i * 7.125) + 14).toFixed(1) + 'v' + (i % 5 ? 6 : 13);
    for (i = 0; i < 36; i++) beads += '<circle r="2" transform="rotate(' + i * 10 + ') translate(62)"/>';
    for (i = 0; i < 4; i++) beads += '<g transform="rotate(' + i * 90 + ')"><circle cx="11.6" cy="11.6" r="3.8"/><circle cx="22" cy="10.4" r="3.8"/><circle cx="10.4" cy="22" r="3.8"/></g>';

    // 银币贴着线来回滚，光圈和指针用同一个节奏。off 是离线中心的距离，朝上为正
    function rock(tag, values) { return '<' + tag + ' dur="10s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" ' + values + '/>'; }
    function ride(off) {
      return rock('animateMotion', 'keyPoints="0;1;0" path="' + plot(function (x) {
        var k = (grow(x + 1) - grow(x - 1)) / 2, n = off / Math.hypot(1, k);
        return [x + k * n, grow(x) - n];
      }, 86, 176, 4) + '"');
    }

    return scene('capital',
      '<rect x="-1" width="287" height="546" fill="var(--g-bg)"/><path d="' + waves + '" fill="none" stroke="var(--g-wave)" stroke-width="1.1"/>' +
      '<g fill="none" stroke="var(--g-lace)"><path d="' + rosette(120, 346, 196, 44, 7, .72) + '"/><path d="' + rosette(262, 30, 120, 26, 7, .5) + '"/></g>' +
      '<path class="on" fill="none" stroke="var(--g-halo)" stroke-width="1.2" d="' + rosette(0, 0, 98, 28, 6, .84) + '">' + ride(78) + '</path>' +
      '<path d="' + years + '" stroke="var(--g-tick)" stroke-width="1.8"/>',
      ln(plot(function (x) { return [x, grow(x)]; }, -2, 287, 5), 'var(--g-line)', 12) +
      '<g class="on"><path d="M0 0L8 15H-8Z" fill="#ff6a3d">' + ride(-12) + '</path><g>' + ride(78) +
      '<circle r="69" fill="#f3f5f4" stroke="#20292d" stroke-width="6"/><path d="M-24 61.5A66 66 0 0 0 61.5-24A75 75 0 0 1-24 61.5Z" fill="#b9c2c6"/>' +
      '<g>' + rock('animateTransform', 'attributeName="transform" type="rotate" values="0;75;0"') + '<g fill="#20292d">' + beads + '</g>' +
      '<g fill="none" stroke="#20292d"><circle r="57.5" stroke-width="1.8"/><circle r="35" stroke-width="2.4"/><path d="M0-54V54M-54 0H54" stroke-width="8"/></g></g></g></g>');
  }

  /* ---------- Blog：一篇文章一幅画，文章在 front matter 里用 art 点名 ----------
   * 画宽 585，和首页左栏一样宽，图形居中，底线粗 12、贴着下边。排在最后的那幅，底线正好压在主线上。
   * 图形画在正中 164 × 164 以内，字放在两边：窄屏只留正中这一块，字不显示。 */
  function figure(label, body) {
    return '<svg viewBox="0 0 585 164" preserveAspectRatio="xMidYMax slice" role="img" aria-label="' + label + '">' + body + '</svg>';
  }
  // 线上的站，和站名。朝左的字写在左边
  function node(x, y, name, left) {
    return '<circle cx="' + x + '" cy="' + y + '" r="11" fill="var(--bg)" stroke="currentColor" stroke-width="5"/>' +
      '<text x="' + (left ? 210 : 374) + '" y="' + (y + 7) + '"' + (left ? ' text-anchor="end"' : '') + '>' + name + '</text>';
  }

  // Meta-Harness 的外循环
  function loop() {
    var t = isEn ? ['read history', 'propose', 'evaluate', 'archive', 'outer loop'] : ['读历史', '提候选', '跑评测', '写回去', '外循环'];
    var ring = 'M292 158A76 76 0 0 0 292 6A76 76 0 0 0 292 158';
    return figure(isEn ? 'The Meta-Harness outer loop: read history, propose, evaluate, archive, repeat' : 'Meta-Harness 的外循环：读历史、提候选、跑评测、写回去，再来一圈',
      ln(ring, 'currentColor', 12) + node(352, 129, t[0]) + node(352, 35, t[1]) + node(232, 35, t[2], true) + node(232, 129, t[3], true) +
      '<text class="name" x="292" y="89" text-anchor="middle">' + t[4] + '</text>' +
      '<circle r="10" fill="var(--hot)"><animateMotion dur="7s" repeatCount="indefinite" path="' + ring + '"/></circle>');
  }

  // Context Language Models：上下文是一个文件。旧的几行变红，缩成一条笔记，再接着往下写
  function context() {
    var t = isEn ? ['take a note', 'drop old', 'add new', 'context'] : ['记笔记', '删旧的', '加新的', '上下文'];
    var T = 8, note = 30, size = [note, 74, 52, 64, 74, 52];   // 第 1 到 6 行的长短。改完一轮，剩下的和开头一模一样，才能一直接着放

    // stops 是 [秒, 值]，停在最后一个值上，直到下一轮
    function move(attr, stops, jump) {
      stops = stops.concat([[T, stops[stops.length - 1][1]]]);
      return '<animate attributeName="' + attr + '" dur="' + T + 's" repeatCount="indefinite" values="' + stops.map(function (s) { return s[1]; }).join(';') +
        '" keyTimes="' + stops.map(function (s) { return +(s[0] / T).toFixed(4); }).join(';') +
        (jump ? '" calcMode="discrete"/>' : '" calcMode="spline" keySplines="' + stops.slice(1).map(function () { return '.4 0 .2 1'; }).join(';') + '"/>');
    }
    function row(i) { return 34 + i * 17; }
    function bar(i, length, body, color) {
      return '<line x1="254" x2="' + (254 + length) + '" y1="' + row(i) + '" y2="' + row(i) + '"' + (color ? ' stroke="' + color + '"' : '') + '>' + (body || '') + '</line>';
    }
    function slide(from, to, i, j) { var s = [[0, row(i)], [from, row(i)], [to, row(j)]]; return move('y1', s) + move('y2', s); }

    var lines = bar(0, 40) + bar(1, note), i, w, at;
    for (i = 2; i < 5; i++) lines += bar(i, size[i - 1], move('opacity', [[0, 1], [1.4, 0]], true));
    for (i = 1; i < 5; i++) {
      w = 254 + size[i - 1]; at = i * .25 - .1;
      lines += bar(i, 0, move('x2', [[0, 254], [at, 254], [at + .4, w], [2.1, w], [2.7, 254 + note]]) + slide(2.1, 2.7, i, 1) +
        (i > 1 ? move('opacity', [[0, 1], [2.75, 0]], true) : move('opacity', [[0, 1], [3.2, 1], [3.7, 0]])), 'var(--hot)');
    }
    for (i = 5; i < 7; i++) lines += bar(i, size[i - 1], slide(2.6, 3.2, i, i - 3));
    for (i = 4; i < 7; i++) {
      w = 254 + size[i - 1]; at = 4 + (i - 4) * .8;
      lines += bar(i, 0, move('x2', [[0, 254], [at, 254], [at + .6, w]]));
    }

    return figure(isEn ? 'The context as a file: drop old lines, leave a note, keep writing' : '上下文是一个文件：删掉旧的几行，留一条笔记，再接着往下写',
      ln('M292 158H233V6H323L351 34V158Z', 'currentColor', 12) + '<path d="M323 8V34H349" fill="none" stroke="currentColor" stroke-width="5"/>' +
      '<g stroke="currentColor" stroke-width="6">' + lines + '</g>' + node(351, 55, t[0]) + node(351, 91, t[1]) + node(351, 127, t[2]) +
      '<text class="name" x="210" y="98" text-anchor="end">' + t[3] + '</text>' +
      '<circle cx="351" cy="91" r="10" fill="var(--hot)">' + move('cy', [[0, 91], [1.5, 91], [2, 55], [3.3, 55], [3.8, 127], [6.6, 127], [7.2, 91]]) + '</circle>');
  }

  // 还没有画的文章，先画一条「一」
  function one() {
    return '<svg viewBox="0 0 585 164" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + ln('M214 82H370', 'currentColor', 12) +
      '<circle r="10" fill="var(--hot)"><animateMotion dur="6s" repeatCount="indefinite" calcMode="spline" keyPoints="0;1;0" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" path="M232 82H352"/></circle></svg>';
  }

  var art = { word: word, llm: llm, cs: cs, economic: economic, computer: computer, energy: energy, algo: algo, embodied: embodied, capital: capital, loop: loop, context: context, one: one };

  // 只让看得见的画动，滚出屏幕就停住；系统要求减少动态效果时，全部定格
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target[e.isIntersecting ? 'unpauseAnimations' : 'pauseAnimations'](); });
  }, { rootMargin: '100px' });

  // 把 root 里点了名的画都画上。文章列表是后来才加载的，script.js 排好之后会再调用一次
  window.drawArt = function (root) {
    root.querySelectorAll('[data-art]').forEach(function (el) {
      var a = art[el.dataset.art];
      el.insertAdjacentHTML('afterbegin', typeof a === 'function' ? a() : a || '');
      var svg = el.querySelector('svg');
      if (!svg) return;
      if (still) { svg.setCurrentTime(1.4); svg.pauseAnimations(); } else watch.observe(svg);
    });
  };
  window.drawArt(document);
})();

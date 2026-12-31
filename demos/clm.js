/* 《Context Language Models》一文的五个演示，画进正文里的 <figure class="demo" data-demo="名字">。
 * 文章的 front matter 写了 demos: clm，post.js 才会在正文排好之后加载这里。
 * 滚到跟前自动放一遍；系统开了“减少动态效果”就直接停在最后的画面，按了按钮才动。 */
(function () {
  var isEn = document.documentElement.lang === 'en';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function t(zh, en) { return isEn ? en : zh; }

  /* ---------- 五个演示共用 ---------- */
  function add(parent, tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  function addSvg(parent, tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    parent.append(node);
    return node;
  }

  function addButton(parent, text, onClick) {
    var button = add(parent, 'button', '', text);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
  }

  // 一排只能选一个的按钮；返回的函数用来从外面改选中项
  function addChoice(parent, label, items, value, onPick) {
    var box = add(parent, 'div', 'demo-seg');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    var buttons = items.map(function (item) {
      return addButton(box, item[1], function () { mark(item[0]); onPick(item[0]); });
    });
    function mark(now) {
      items.forEach(function (item, i) { buttons[i].setAttribute('aria-pressed', String(item[0] === now)); });
    }
    mark(value);
    return mark;
  }

  function addKey(parent, items) {
    var list = add(parent, 'ul', 'demo-key');
    items.forEach(function (item) { add(list, 'li', item[0], item[1]); });
  }

  // 标题和选项在上，画面在下，正文里写好的图注留在最后
  function frame(figure, title) {
    var box = document.createElement('div');
    figure.prepend(box);
    figure.setAttribute('aria-live', 'off');   // 正文区是 aria-live，画面一直在变，别让读屏跟着念
    var head = add(box, 'div', 'demo-head');
    add(head, 'p', 'demo-title', title);
    return { box: box, opts: add(head, 'div', 'demo-opts') };
  }

  // 装上时叫一次，之后宽度变了、网络字体到了再叫
  function onWidth(node, draw) {
    var last = node.clientWidth;
    draw(last);
    new ResizeObserver(function () {
      if (node.clientWidth === last) return;
      last = node.clientWidth;
      requestAnimationFrame(function () { draw(last); });
    }).observe(node);
    document.fonts.ready.then(function () { draw(node.clientWidth); });
  }

  // offsetHeight 会四舍五入，占位置要往上取整
  function tall(node) { return Math.ceil(node.getBoundingClientRect().height); }

  // 说明有长有短。按最长的一句占住高度，换字时下面的正文才不会跟着跳
  function hold(note, texts) {
    onWidth(note, function () {
      var now = note.textContent;
      note.style.minHeight = '';
      var heights = texts.map(function (text) {
        note.textContent = text;
        return tall(note);
      });
      note.style.minHeight = Math.max.apply(null, heights) + 'px';
      note.textContent = now;
    });
  }

  // 播放：step(毫秒) 推进画面，返回 true 就是放完了。滚出屏幕先停着，回来接着放。
  // 第一次滚到屏幕靠上的位置会自己开始；读者先动了手，就不再自动放
  function player(figure, step, onChange) {
    var playing = false, visible = false, request = 0, last = 0, cue = null;

    function tick(now) {
      var ms = Math.max(0, Math.min(now - last, 60));
      last = now;
      if (step(ms)) { set(false); return; }
      request = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(request);
      if (!playing || !visible) return;
      last = performance.now();
      request = requestAnimationFrame(tick);
    }
    function set(on) {
      if (cue) cue.disconnect();
      playing = on;
      if (onChange) onChange(on);
      sync();
    }

    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(figure);
    if (!calm) {
      cue = new IntersectionObserver(function (entries) {
        if (entries[entries.length - 1].isIntersecting) set(true);
      }, { rootMargin: '0px 0px -25% 0px' });
      cue.observe(figure);
    }
    if (onChange) onChange(false);
    return set;
  }

  // 先快后慢，超出 0–1 的部分截掉
  function ease(u) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); }

  function short(tokens) { return tokens < 1000 ? String(tokens) : (tokens / 1000).toFixed(1) + 'K'; }

  /* ---------- 一、同一份输入，三种管法 ---------- */
  function lanes(figure) {
    var LIMIT = 32768, CHUNK = 3970, BRIEF = 1300;   // token 数：上限、每段、每次总结
    var FITS = Math.floor(LIMIT / CHUNK);            // 一直往后接，装得下 8 段
    var EVERY = 6;                                   // 总结到上限的 3/4 就触发，大约 6 段一次
    var HEIGHT = 22;
    // 每一档读几段、一段放几毫秒，和论文图 2 里三种方法最后的留存率（%）
    var levels = {
      1: { chunks: 8, ms: 900, kept: [100, 56, 100], say: t('刚好装得下，什么都不管也没事；总结了 1 次，已经丢了一些。', 'It just fits, so doing nothing works. One summary already lost some lines.') },
      3: { chunks: 24, ms: 440, kept: [36, 11, 100], say: t('只追加的停在第 8 段；总结做了 4 次，每次都丢一些；CLM 每读一段就删掉填充。', 'Append-only stopped at chunk 8. Four summaries each lost lines. CLM deleted the filler after every chunk.') },
      12: { chunks: 96, ms: 130, kept: [9, 4, 100], say: t('输入越长，差距越大。CLM 的上下文里只剩要留的行，一直没碰到上限。', 'The longer the input, the wider the gap. CLM holds only the lines to keep and never reaches the limit.') }
    };
    var level = levels[3], at = calm ? level.chunks : 0, unit = 0, running = false;

    // 每段有 2–8 行要留住，一行约 25 token。用固定的伪随机数，每次放出来都一样
    var needles = [], seed = 5;
    while (needles.length < 96) {
      seed = seed * 16807 % 2147483647;
      needles.push((2 + seed % 7) * 25);
    }

    var ui = frame(figure, t('同一份输入，三种管法', 'One input, three ways to manage it'));
    add(ui.opts, 'span', '', t('输入是上限的', 'Input ÷ limit'));
    addChoice(ui.opts, t('输入量', 'Input size'), [[1, t('1 倍', '1×')], [3, t('3 倍', '3×')], [12, t('12 倍', '12×')]], 3, function (times) {
      level = levels[times];
      at = calm ? level.chunks : 0;
      draw();
      play(!calm);
    });
    addKey(ui.box, [
      ['', t('要留住的行', 'Lines to keep')],
      ['is-idle', t('填充', 'Filler')],
      ['is-brief', t('总结', 'Summary')],
      ['is-mine', t('模型正在删', 'Being deleted by the model')]
    ]);
    var stage = add(ui.box, 'div', 'lanes');
    add(stage, 'small', '', t('上限 32K', '32K limit'));
    var rows = [t('只追加', 'Append only'), t('快满就总结', 'Summarize when nearly full'), t('CLM：自己改', 'CLM: edits its own context')].map(function (name) {
      var row = add(stage, 'div', 'lane');
      var line = add(row, 'p');
      add(line, 'strong', '', name);
      var state = add(line, 'span');
      var svg = addSvg(row, 'svg', { 'aria-hidden': 'true' });
      addSvg(svg, 'rect', { class: 'rail', width: '100%', height: HEIGHT });
      return {
        text: add(state, 'span'),
        kept: add(state, 'b'),
        svg: svg,
        idle: addSvg(svg, 'path', { class: 'idle' }),
        brief: addSvg(svg, 'path', { fill: 'url(#clm-brief)' }),
        mine: addSvg(svg, 'path', { class: 'mine' }),
        pin: addSvg(svg, 'path', { class: 'pin' })
      };
    });
    var hatch = addSvg(rows[1].svg, 'pattern', { id: 'clm-brief', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
    addSvg(hatch, 'rect', { class: 'idle', width: 5, height: 5 });
    addSvg(hatch, 'rect', { class: 'pin', width: 2, height: 5 });

    var foot = add(ui.box, 'div', 'demo-foot');
    var button = addButton(foot, '', function () {
      if (running) { play(false); return; }
      if (at >= level.chunks) at = 0;
      play(true);
    });
    var note = add(foot, 'p', 'demo-note');
    hold(note, [1, 3, 12].map(function (times) { return levels[times].say; }));

    // 从第几个 token 画到第几个；要留的行太窄，至少画 2px
    function bar(from, to, least) {
      if (to <= from) return '';
      return 'M' + from * unit + ' 0h' + Math.max((to - from) * unit, least || 0) + 'v' + HEIGHT + 'H' + from * unit + 'z';
    }
    // 第 i 段：开头几行要留，后面全是填充
    function chunk(fill, i, from, size) {
      fill.idle += bar(from, from + size);
      fill.pin += bar(from, from + Math.min(size, needles[i]), 2);
    }
    function show(row, fill, text, isStuck) {
      var over = at >= level.chunks;
      ['idle', 'brief', 'mine', 'pin'].forEach(function (name) { rows[row][name].setAttribute('d', fill[name] || ''); });
      rows[row].text.textContent = over ? (isStuck ? t('满了，只留住', 'full, kept') : t('留住', 'kept')) : text;
      rows[row].kept.textContent = over ? level.kept[row] + '%' : '';
    }
    function size(tokens) { return t('上下文 ', 'context ') + short(Math.round(tokens)); }

    function draw() {
      var n = Math.min(Math.floor(at), level.chunks - 1);   // 正在读第几段，从 0 数起
      var u = at - n;                                        // 这一段走到哪儿了：先进来，停一下，再收拾
      var come = CHUNK * ease(u / .45), isTidying = u > .45, tidy = ease((u - .6) / .4);
      var fill, from, i;

      // 只追加：装满 8 段就再也读不进来
      var isStuck = n >= FITS;
      fill = { idle: '', pin: '' };
      for (i = 0; i < Math.min(n, FITS); i++) chunk(fill, i, i * CHUNK, CHUNK);
      if (isStuck) fill.idle += bar(FITS * CHUNK, n > FITS ? LIMIT : Math.min(LIMIT, FITS * CHUNK + come));
      else chunk(fill, n, n * CHUNK, come);
      show(0, fill, isStuck ? t('满了，停在第 8 段', 'full, stopped at chunk 8') : size(n * CHUNK + come), isStuck);

      // 总结：每 6 段压成一小块，原文就没了
      var since = n % EVERY, total;
      fill = { idle: '', pin: '' };
      from = n >= EVERY ? BRIEF : 0;
      total = from + since * CHUNK + come;
      if (since === EVERY - 1 && isTidying) {
        total += (BRIEF - total) * tidy;
        fill.brief = bar(0, total);
      } else {
        fill.brief = bar(0, from);
        for (i = 0; i < since; i++) chunk(fill, n - since + i, from + i * CHUNK, CHUNK);
        chunk(fill, n, from + since * CHUNK, come);
      }
      show(1, fill, size(total));

      // CLM：读完一段，当场删掉填充，只剩要留的行
      fill = {};
      from = Math.min(come, needles[n]);
      for (i = 0; i < n; i++) from += needles[i];
      total = from + Math.max(0, come - needles[n]) * (1 - tidy);
      fill.pin = bar(0, from);
      fill[isTidying ? 'mine' : 'idle'] = bar(from, total);
      show(2, fill, size(total));

      note.textContent = at >= level.chunks ? level.say : t('读到第 ' + (n + 1) + ' / ' + level.chunks + ' 段', 'Reading chunk ' + (n + 1) + ' of ' + level.chunks);
    }

    var play = player(figure, function (ms) {
      at = Math.min(level.chunks, at + ms / level.ms);
      draw();
      return at >= level.chunks;
    }, function (on) {
      running = on;
      button.textContent = on ? t('暂停', 'Pause') : at >= level.chunks ? t('重放', 'Replay') : at ? t('继续', 'Resume') : t('播放', 'Play');
    });
    onWidth(stage, function (width) { unit = width / LIMIT; draw(); });
  }

  /* ---------- 二、上下文就是一个文件 ---------- */
  function file(figure) {
    // 一道虚构的题：角色、内容、token 数。超过 1K 的画成一大段
    var turns = [
      ['system', t('这个文件就是你的上下文，可以直接改。', 'This file is your context. You can edit it.'), 900],
      ['user', t('《候鸟日志》的作者守过一座灯塔，它是哪年建成的？', 'The author of Migrant Log once kept a lighthouse. When was it built?'), 60],
      ['assistant', t('搜索：候鸟日志 作者', 'Search: Migrant Log author'), 40],
      ['tool', t('10 条搜索结果', '10 search results'), 4800],
      ['assistant', t('搜索：候鸟日志 守塔人', 'Search: Migrant Log lighthouse keeper'), 40],
      ['tool', t('10 条搜索结果', '10 search results'), 4800],
      ['assistant', t('打开：雾角灯塔志', 'Open: History of Fog Cape Light'), 40],
      ['tool', t('《雾角灯塔志》全文', 'Full text of the history'), 8100],
      ['assistant', t('1894 年。', '1894.'), 20]
    ];
    var codes = [
      'CTX = "/tmp/.live_ctx/LIVE_CTX_MAIN.txt"\n' +
      'MARK = "[[CTX_TURN "\n\n' +
      'def swap(n, new):\n' +
      '  turns = open(CTX).read().split(MARK)\n' +
      '  for i, t in enumerate(turns):\n' +
      '    if t.startswith(f"{n} "):\n' +
      '      head = t.split("\\n")[0]\n' +
      '      turns[i] = f"{head}\\n{new}\\n"\n' +
      '  open(CTX, "w").write(MARK.join(turns))\n\n' +
      'swap(3, "' + t('搜过，10 条都不相关。', 'Searched. All 10 irrelevant.') + '")',

      's = open(CTX).read()\n' +
      's = s.replace("[[CTX_TURN 5 role=tool]]",\n' +
      '              "[[CTX_TURN 5 role=notes]]")\n' +
      'open(CTX, "w").write(s)\n' +
      'swap(5, "' + t('作者 1968–74 年守过雾角灯塔。', 'Author kept Fog Cape Light.') + '")',

      'swap(5, "' + t('作者守过雾角灯塔，1894 年建成。', 'Fog Cape Light, built 1894.') + '")\n' +
      'swap(7, "' + t('读完了，要点记在第 5 轮。', 'Read. Key fact is in turn 5.') + '")'
    ];
    // 每一步：露出前几轮、说明、模型写的第几段代码、这段代码把哪几轮改成什么样
    var steps = [
      { turns: 2, say: t('系统提示里写着这个文件的路径。里面是什么，模型下一轮看到的就是什么。', 'The system prompt gives this file’s path. Whatever is in it is what the model sees next turn.') },
      { turns: 4, say: t('第一次搜索，拿回 4.8K token，没有一条对得上。', 'The first search returns 4.8K tokens. None of it helps.') },
      { turns: 4, code: 0, edit: { 3: ['tool', t('搜过，10 条都不相关。', 'Searched. All 10 irrelevant.'), 25] }, say: t('模型写了个函数 swap，把第 3 轮换成一句话。一存盘，上下文就变短了。', 'The model writes a function, swap, and replaces turn 3 with one line. Saving the file shortens the context.') },
      { turns: 6, say: t('第二次搜索，又是 4.8K，这次有一条有用。', 'The second search adds another 4.8K. One result is useful.') },
      { turns: 6, code: 1, edit: { 5: ['notes', t('作者 1968–74 年守过雾角灯塔。', 'Author kept Fog Cape Light.'), 35] }, say: t('它把这一轮改成自己起的角色 notes，只留下线索。', 'It turns that turn into notes, a role it made up, and keeps only the lead.') },
      { turns: 8, say: t('打开原文，又进来 8.1K。', 'Opening the source brings in 8.1K more.') },
      { turns: 8, code: 2, edit: { 5: ['notes', t('作者守过雾角灯塔，1894 年建成。', 'Fog Cape Light, built 1894.'), 35], 7: ['tool', t('读完了，要点记在第 5 轮。', 'Read. Key fact is in turn 5.'), 25] }, say: t('把年份补进笔记，原文换成一句话。swap 是前面写好的，直接再用。', 'It adds the year to its notes and swaps the document for one line, reusing swap.') },
      { turns: 9, say: t('答出来了。上面短的一截是现在的上下文，长的一截是一直往后接会有的长度。', 'Answered. Above, the short bar is the context now; the long one is what appending everything would give.') }
    ];
    var FULL = 20000, last = steps.length - 1;
    var at = calm ? last : 0, isDone = true, isAuto = !calm, running = false, clock = 0;

    var ui = frame(figure, t('看模型改自己的上下文', 'Watch the model edit its own context'));
    var count = add(ui.opts, 'span', 'edit-at');
    var seg = add(ui.opts, 'div', 'demo-seg');
    var prev = addButton(seg, t('上一步', 'Back'), function () {
      isAuto = false;
      play(false);
      still(function () { go(at - 1, true); });
    });
    var toggle = addButton(seg, '', function () {
      if (running && isAuto) { play(false); return; }
      if (at === last) still(function () { go(0); });
      isAuto = true;
      play(true);
    });
    var next = addButton(seg, t('下一步', 'Next'), function () {
      isAuto = false;
      go(at + 1, calm);
      play(!isDone);
    });

    var note = add(ui.box, 'p', 'edit-note');
    hold(note, steps.map(function (step) { return step.say; }));
    var gauge = add(ui.box, 'div', 'gauge');
    var line = add(gauge, 'p');
    var nowText = add(add(line, 'span', '', t('现在 ', 'Now: ')), 'b');
    var pileText = add(line, 'span');
    var track = add(gauge, 'div');
    var pileBar = add(track, 'i'), nowBar = add(track, 'i');

    var box = add(ui.box, 'div', 'file');
    add(box, 'p', '', '/tmp/.live_ctx/LIVE_CTX_MAIN.txt');
    var list = add(box, 'ol');
    var rows = turns.map(function (turn) {
      var row = add(list, 'li');
      var cell = add(row, 'div');
      var parts = { row: row, role: add(cell, 'span', 'role'), text: add(cell, 'span', 'text'), size: add(cell, 'span', 'size') };
      if (turn[2] > 1000) add(cell, 'div', 'bulk').style.setProperty('--k', turn[2] / 1000);
      return parts;
    });
    var panels = codes.map(function (text) {
      var pre = add(box, 'pre');
      var code = add(pre, 'code', 'language-python', text);
      if (window.hljs) window.hljs.highlightElement(code);
      return pre;
    });

    // 每次都从头推到这一步，前进后退就不会对不上
    function draw() {
      var now = turns.map(function (turn) { return { role: turn[0], text: turn[1], size: turn[2] }; });
      steps.slice(0, at + 1).forEach(function (step, i) {
        Object.keys(step.edit || {}).forEach(function (n) {
          if (i === at && !isDone) { now[n].isCut = true; return; }
          now[n] = { role: step.edit[n][0], text: step.edit[n][1], size: step.edit[n][2], isEdited: true };
        });
      });

      var total = 0, piled = 0;
      now.forEach(function (turn, n) {
        var isOn = n < steps[at].turns, row = rows[n];
        row.row.className = [isOn && 'on', turn.isCut && 'cut', turn.isEdited && 'mine slim'].filter(Boolean).join(' ');
        row.row.setAttribute('aria-hidden', String(!isOn));
        row.role.textContent = n + ' ' + turn.role;
        row.text.textContent = turn.text;
        row.size.textContent = short(turn.size);
        if (isOn) { total += turn.size; piled += turns[n][2]; }
      });
      nowText.textContent = short(total) + t(' token', ' tokens');
      pileText.textContent = t('只追加的话 ', 'Append-only: ') + short(piled) + t(' token', ' tokens');
      nowBar.style.width = total / FULL * 100 + '%';
      pileBar.style.width = piled / FULL * 100 + '%';

      panels.forEach(function (pre, i) { pre.hidden = i !== steps[at].code; });
      note.textContent = steps[at].say;
      count.textContent = at + 1 + ' / ' + steps.length;
      prev.disabled = at === 0;
      next.disabled = at === last;
    }

    // 不带过渡地换画面。往回走要用它：旧内容还没收完、代码已经出来，框会被撑高一下
    function still(change) {
      ui.box.classList.add('still');
      change();
      void box.offsetHeight;   // 先按“不要过渡”排好版，再把过渡还回去
      ui.box.classList.remove('still');
    }

    // 有代码的步骤先标出要改的几轮，过一会儿才真的改；isSkipped 是直接看结果
    function go(n, isSkipped) {
      at = n;
      clock = 0;
      isDone = !!isSkipped || !steps[n].edit;
      draw();
    }

    var play = player(figure, function (ms) {
      clock += ms;
      if (!isDone && clock > 1500) { isDone = true; draw(); }
      if (clock < (steps[at].edit ? 5400 : 3200)) return false;
      if (!isAuto || at === last) return true;
      go(at + 1);
      return false;
    }, function (on) {
      running = on;
      toggle.textContent = on && isAuto ? t('暂停', 'Pause') : at === last ? t('重放', 'Replay') : t('播放', 'Play');
    });

    // 每一步高低不同。先量出最高的一步，把位置占住，放的时候下面的正文才不会跟着跳
    onWidth(box, function () {
      still(function () {
        var back = [at, isDone], tallest = 0;
        box.style.minHeight = '';
        steps.forEach(function (_, n) {
          at = n;
          [false, true].forEach(function (state) {
            isDone = state;
            draw();
            tallest = Math.max(tallest, tall(box));
          });
        });
        box.style.minHeight = tallest + 'px';
        at = back[0];
        isDone = back[1];
        draw();
      });
    });
  }

  /* ---------- 三、改在哪里，要重算多少 ---------- */
  function cache(figure) {
    var P = 20000, G = 500, NEW = 2000, EDIT = 300;   // 输入、生成、这一轮新增、改成的那一小段
    var OLD = P - NEW, LAST = OLD - EDIT;
    var TOKEN = 48.7e9, PAIR = 3.93e5;                // Qwen3.6-27B 的两个常数，见正文的公式

    // spans 是要重新算的几段，[从, 到]
    function flops(spans) {
      return spans.reduce(function (sum, span) {
        return sum + TOKEN * (span[1] - span[0]) + PAIR * (span[1] * span[1] - span[0] * span[0]) / 2;
      }, TOKEN * G + PAIR * (G * P + G * G / 2));
    }
    var least = flops([[OLD, P]]);

    var ui = frame(figure, t('改在哪里，要重算多少', 'Where you edit decides what gets recomputed'));
    addKey(ui.box, [
      ['is-idle', t('直接用缓存', 'From cache')],
      ['is-mine', t('改动', 'The edit')],
      ['', t('要重新算', 'Computed again')],
      ['is-stale', t('沿用旧状态', 'Old state reused')]
    ]);

    function addRow(name) {
      var row = add(ui.box, 'div', 'serve');
      var line = add(row, 'p');
      add(line, 'strong', '', name);
      var text = add(line, 'span');
      var cost = add(text, 'span'), times = add(text, 'b');
      if (isEn) add(text, 'span', '', ' append-only');
      var bar = add(row, 'div');
      var cells = [0, 1, 2, 3].map(function () { return add(add(bar, 'i'), 'span'); });
      return function (parts, spans) {   // parts：填法、从、到、写在上面的字
        parts.forEach(function (part, i) {
          var share = (part[2] - part[1]) / P, cell = cells[i].parentNode;
          cells[i].textContent = part[3];
          cell.className = part[0];
          cell.hidden = !share;
          cell.style.width = share * 100 + '%';
          cell.classList.toggle('tight', cells[i].offsetWidth + 6 > share * bar.clientWidth);
        });
        var sum = flops(spans);
        cost.textContent = (sum / 1e15).toFixed(2) + t(' PFLOPs，是只追加的', ' PFLOPs,');
        times.textContent = (sum / least).toFixed(1) + t(' 倍', '×');
      };
    }
    var standard = addRow(t('普通前缀缓存', 'Standard prefix cache'));
    var suffix = addRow(t('加上 SCR', 'With SCR'));

    var knife = add(ui.box, 'input', 'knife');
    knife.type = 'range';
    knife.min = 0;
    knife.max = LAST;
    knife.step = 100;
    knife.value = calm ? P / 2 : LAST;
    knife.setAttribute('aria-label', t('改动的位置', 'Position of the edit'));
    knife.addEventListener('input', function () { play(false); draw(); });
    var where = add(ui.box, 'p', 'knife-at');
    hold(where, [spot(P / 2)]);

    function spot(a) {
      if (a === LAST) return t('改在末尾，后面没有旧内容要重算。', 'Edit at the tail: nothing old after it.');
      var at = a.toLocaleString('en-US'), rest = (LAST - a).toLocaleString('en-US');
      return t('改在' + (a ? '第 ' + at + ' 个 token' : '开头') + '，后面还有 ' + rest + ' 个没变。', 'Edit at ' + (a ? 'token ' + at : 'the start') + '; ' + rest + ' unchanged tokens follow it.');
    }

    function draw() {
      var a = Number(knife.value), b = a + EDIT;
      var cached = t('缓存', 'cached'), again = t('重算', 'recomputed'), fresh = t('新增', 'new');
      standard([['idle', 0, a, cached], ['mine', a, b, ''], ['', b, OLD, again], ['', OLD, P, fresh]], [[a, P]]);
      suffix([['idle', 0, a, cached], ['mine', a, b, ''], ['stale', b, OLD, t('沿用', 'reused')], ['', OLD, P, fresh]], [[a, b], [OLD, P]]);
      where.textContent = spot(a);
      knife.setAttribute('aria-valuetext', where.textContent);
    }

    // 开场自己挪一次：从末尾挪到正中间
    var clock = 0;
    var play = player(figure, function (ms) {
      clock = Math.min(1, clock + ms / 2600);
      knife.value = LAST + (P / 2 - LAST) * clock * clock * (3 - 2 * clock);
      draw();
      return clock === 1;
    });
    onWidth(ui.box, draw);
  }

  /* ---------- 四、准确率和算力 ---------- */
  function pareto(figure) {
    // 从论文图 5、图 19 的矢量坐标换算回来：每题 PFLOPs、准确率（%）
    var data = {
      '27B': {
        bcp: { Base: [1.33, 26.5], RLM: [1.36, 31.0], ACM: [2.04, 16.0], 'Self-Compact': [3.59, 35.7], CLM: [5.90, 59.4], Summary: [7.52, 53.3], MEM1: [8.30, 39.4] },
        tb: { RLM: [1.93, 27.3], Base: [2.07, 48.3], MEM1: [2.37, 21.8], CLM: [3.94, 53.4], Summary: [5.59, 53.4], 'Self-Compact': [7.97, 46.1], ACM: [8.43, 46.6] },
        lite: { Base: [1.59, 62.9], ACM: [1.60, 65.1], RLM: [1.61, 36.4], MEM1: [2.42, 37.2], CLM: [2.54, 73.7], Summary: [2.79, 67.0], 'Self-Compact': [2.86, 59.7] }
      },
      '9B': {
        bcp: { Base: [0.37, 6.7], ACM: [0.66, 7.0], 'Self-Compact': [0.67, 42.3], MEM1: [2.33, 20.6], Summary: [3.57, 37.7], CLM: [6.97, 39.9] },
        tb: { CLM: [0.65, 20.7], MEM1: [0.66, 7.3], Base: [0.67, 23.9], Summary: [1.47, 27.9], ACM: [2.36, 26.4], 'Self-Compact': [2.71, 25.3] },
        lite: { Base: [0.49, 33.0], CLM: [0.52, 35.2], Summary: [1.13, 43.4], ACM: [1.32, 29.0] }
      }
    };
    var says = {
      '27B': {
        bcp: t('CLM 最准，59.4%，比第二名总结高 6.1 个点，算力还少两成。', 'CLM is the most accurate at 59.4%, 6.1 points above Summary, with a fifth less compute.'),
        tb: t('CLM 和总结并列最准，都是 53.4%，算力只要总结的七成。', 'CLM ties Summary at 53.4%, using 70% of its compute.'),
        lite: t('CLM 最准，73.7%，算力是总结的九成。', 'CLM is the most accurate at 73.7%, using 91% of Summary’s compute.')
      },
      '9B': {
        bcp: t('换成小模型，Self-Compact 更准（42.3% 对 39.9%），算力还不到 CLM 的十分之一。', 'On the small model Self-Compact is more accurate (42.3% vs. 39.9%) at under a tenth of CLM’s compute.'),
        tb: t('CLM 只有 20.7%，还不如什么都不管的 Base（23.9%）。', 'CLM gets 20.7%, below Base, which manages nothing (23.9%).'),
        lite: t('CLM 比 Base 高 2.2 个点，比总结低 8.2 个点。', 'CLM is 2.2 points above Base and 8.2 below Summary.')
      }
    };
    // 同一个测试坐标范围不变，换模型时看得出点往哪儿挪
    var axes = {
      bcp: { x: [0, 3, 6, 9], right: 9.4, y: [0, 20, 40, 60], top: 68 },
      tb: { x: [0, 3, 6, 9], right: 9.4, y: [0, 20, 40, 60], top: 62 },
      lite: { x: [0, 1, 2, 3], right: 3.3, y: [0, 20, 40, 60, 80], top: 84 }
    };
    var names = ['CLM', 'Summary', 'Self-Compact', 'ACM', 'MEM1', 'RLM', 'Base'];
    var tests = [['bcp', 'BrowseComp-Plus'], ['tb', 'TerminalBench 2.1'], ['lite', 'TBLite']];
    var model = '27B', test = 'bcp', isLanded = calm;

    var ui = frame(figure, t('准确率和算力，越靠左上越好', 'Accuracy vs. compute: up and left is better'));
    addChoice(ui.opts, t('模型', 'Model'), [['27B', '27B'], ['9B', '9B']], model, function (value) { model = value; pick(); });
    addChoice(ui.opts, t('测试', 'Benchmark'), tests, test, function (value) { test = value; pick(); });
    var plot = add(ui.box, 'div', 'plot');
    var svg = addSvg(plot, 'svg', { role: 'img' });
    var back = addSvg(svg, 'g');
    var front = addSvg(svg, 'polyline', { class: 'front' });
    var dots = {};
    names.slice().reverse().forEach(function (name) {   // CLM 最后画，压在最上面
      var dot = addSvg(svg, 'g', { class: 'dot' });
      addSvg(dot, 'circle', { class: 'hit', r: 16 });
      addSvg(dot, 'circle', { r: name === 'CLM' ? 9 : 6.5 });
      addSvg(dot, 'text').textContent = name;
      dot.addEventListener('pointerenter', function () { showTip(name); });
      dot.addEventListener('pointerleave', function (event) { if (event.pointerType === 'mouse') tip.hidden = true; });
      dots[name] = { node: dot, text: dot.lastChild };
    });
    var tip = add(plot, 'div', 'tip');
    tip.hidden = true;
    plot.addEventListener('pointerdown', function (event) { if (!event.target.closest('.dot')) tip.hidden = true; });
    var note = add(ui.box, 'p', 'demo-note');
    hold(note, tests.reduce(function (list, item) { return list.concat(says['27B'][item[0]], says['9B'][item[0]]); }, []));
    var more = add(ui.box, 'details');
    add(more, 'summary', '', t('看数据', 'Show the numbers'));
    var table = add(more, 'table');

    function pick() { isLanded = true; play(false); draw(); }

    function showTip(name) {
      var dot = dots[name], value = data[model][test][name];
      tip.textContent = name + t('：', ': ') + value[1].toFixed(1) + '%' + t('，', ', ') + value[0].toFixed(2) + ' PFLOPs';
      tip.hidden = false;
      var half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(plot.clientWidth - half, dot.x)) + 'px';
      tip.style.top = dot.y + 'px';
    }

    function draw() {
      var view = data[model][test], axis = axes[test];
      var width = plot.clientWidth, height = width < 480 ? 320 : 380;
      var left = 36, right = width - 6, top = 30, bottom = height - 50;
      function X(value) { return left + value / axis.right * (right - left); }
      function Y(value) { return bottom - value / axis.top * (bottom - top); }
      function label(x, y, anchor, text) { addSvg(back, 'text', { x: x, y: y, 'text-anchor': anchor }).textContent = text; }

      svg.setAttribute('height', height);
      svg.setAttribute('aria-label', says[model][test]);
      back.replaceChildren();
      axis.y.forEach(function (value) {
        addSvg(back, 'line', { class: 'grid', x1: left, x2: right, y1: Y(value), y2: Y(value) });
        label(left - 8, Y(value) + 5, 'end', value);
      });
      axis.x.forEach(function (value) { label(X(value), bottom + 22, value ? 'middle' : 'start', value); });
      label(0, 12, 'start', t('准确率（%）', 'Accuracy (%)'));
      label(right, height - 4, 'end', t('每题算力（PFLOPs）', 'Compute per question (PFLOPs)'));

      var here = names.filter(function (name) { return view[name]; });
      names.forEach(function (name) {
        var dot = dots[name];
        dot.node.setAttribute('class', 'dot' + (name === 'CLM' ? ' us' : '') + (view[name] ? '' : ' gone'));
        if (!view[name]) return;
        dot.x = X(view[name][0]);
        dot.y = Y(view[name][1]);
        dot.node.style.transform = 'translate(' + dot.x + 'px, ' + (isLanded ? dot.y : bottom) + 'px)';
      });

      // 前沿：花同样多或更少的算力，没有谁更准
      var best = -1;
      var line = here.slice().sort(function (a, b) { return view[a][0] - view[b][0] || view[b][1] - view[a][1]; })
        .filter(function (name) { return view[name][1] > best && (best = view[name][1]); });
      front.setAttribute('points', line.map(function (name) { return dots[name].x + ',' + dots[name].y; }).join(' '));
      front.style.opacity = isLanded ? 1 : 0;
      place(here, line, right);

      note.textContent = says[model][test];
      tip.hidden = true;
      table.replaceChildren();
      var head = add(add(table, 'thead'), 'tr');
      [t('方法', 'Method'), t('准确率', 'Accuracy'), t('每题 PFLOPs', 'PFLOPs / question')].forEach(function (text) { add(head, 'th', '', text); });
      var body = add(table, 'tbody');
      here.slice().sort(function (a, b) { return view[b][1] - view[a][1]; }).forEach(function (name) {
        var row = add(body, 'tr');
        [name, view[name][1].toFixed(1) + '%', view[name][0].toFixed(2)].forEach(function (text) { add(row, 'td', '', text); });
      });
    }

    // 名字先试右、左、上、下，再试四个斜角，挑压得最少的位置：算压到别的点和名字的面积，再加上碰到前沿那条线的点数
    function place(here, line, right) {
      var taken = here.map(function (name) { var d = dots[name]; return [d.x - 9, d.y - 9, d.x + 9, d.y + 9]; });
      var path = [];
      line.slice(1).forEach(function (name, i) {
        var a = dots[line[i]], b = dots[name];
        for (var k = 0; k <= 30; k++) path.push([a.x + (b.x - a.x) * k / 30, a.y + (b.y - a.y) * k / 30]);
      });
      here.forEach(function (name) {
        var dot = dots[name], width = dot.text.getComputedTextLength(), least = Infinity, chosen;
        [[13, 5, 'start', 0], [-13, 5, 'end', -1], [0, -15, 'middle', -.5], [0, 26, 'middle', -.5],
          [11, -13, 'start', 0], [-11, -13, 'end', -1], [11, 22, 'start', 0], [-11, 22, 'end', -1]].forEach(function (spot, i) {
          var x = dot.x + spot[0] + width * spot[3], y = dot.y + spot[1];
          var box = [x - 2, y - 13, x + width + 2, y + 4];
          var bad = (i > 3 ? 1 : 0) + (box[0] < 0 || box[2] > right + 6 ? 9999 : 0)
            + path.filter(function (p) { return p[0] > box[0] && p[0] < box[2] && p[1] > box[1] && p[1] < box[3]; }).length
            + taken.reduce(function (sum, b) {
              return sum + Math.max(0, Math.min(b[2], box[2]) - Math.max(b[0], box[0])) * Math.max(0, Math.min(b[3], box[3]) - Math.max(b[1], box[1]));
            }, 0);
          if (bad < least) { least = bad; chosen = { spot: spot, box: box }; }
        });
        taken.push(chosen.box);
        dot.text.setAttribute('x', chosen.spot[0]);
        dot.text.setAttribute('y', chosen.spot[1]);
        dot.text.setAttribute('text-anchor', chosen.spot[2]);
      });
    }

    // 开场：点先按算力排在底边，再升到各自的准确率
    var play = player(figure, function () { isLanded = true; draw(); return true; });
    onWidth(plot, draw);
  }

  /* ---------- 五、省算力的奖励，发给谁 ---------- */
  function reward(figure) {
    var cost = [0.7, 1, 1.1, 1.3, 1.5, 1.7, 2.1, 2.6];   // 同一道题做 8 次，每次的算力，示意
    var right = [false, true, false, true, true, false, true, false];
    var WEIGHT = .25, MOST = 2.7;                        // 加减分的权重，也是它的上下限；算力一栏的满格
    var isGated = calm, clock = 0;                       // 开场先看“全部一起比”，再换成论文的做法

    var ui = frame(figure, t('省算力的奖励，发给谁', 'Who gets the efficiency bonus?'));
    var mark = addChoice(ui.opts, t('和谁比', 'Compared with'), [[false, t('全部一起比', 'All runs')], [true, t('只和做对的比', 'Correct runs only')]], isGated, function (value) {
      isGated = value;
      play(false);
      draw();
    });
    addKey(ui.box, [
      ['', t('参加比较', 'Compared')],
      ['is-idle', t('不参加', 'Left out')],
      ['is-mean', t('参加比较的平均算力', 'Mean compute of those compared')]
    ]);
    var grid = add(ui.box, 'div', 'runs');
    [t('点一下改', 'Tap to flip'), t('算力', 'Compute'), t('省算力加减分', 'Compute bonus'), t('训练信号', 'Signal')].forEach(function (text) { add(grid, 'small', '', text); });
    var rows = cost.map(function (value, i) {
      var button = addButton(grid, '', function () { right[i] = !right[i]; play(false); draw(); });
      var spent = add(grid, 'div', 'cost');
      add(spent, 'i').style.width = value / MOST * 100 + '%';
      return { button: button, spent: spent, bonus: add(add(grid, 'div', 'gain'), 'i'), sum: add(grid, 'b') };
    });
    var note = add(ui.box, 'p', 'demo-note');
    var says = {
      dull: t('这一组分不出对错，论文训练时直接丢掉。', 'No contrast between right and wrong here. The paper drops such groups.'),
      alone: t('只有一次做对，没有对手可比，加减分全是 0。', 'Only one run is right, so there is nothing to compare it with and every bonus is 0.'),
      gated: t('省多少，只在做对的几次之间比。做错的一律同分，放弃得早也占不到便宜。', 'Compute is compared only among correct runs. Wrong runs all score the same, so giving up early earns nothing.'),
      mixed: t('做错的也算进平均，省算力就成了一项单独的得分。', 'Wrong runs count toward the mean, so saving compute becomes a score of its own.'),
      cheat: function (a, b, gap) {
        return t('同样是做错，第 ' + a + ' 次早早放弃，反而比第 ' + b + ' 次高 ' + gap + '。模型会学到：反正要错，不如早点错。', 'Both are wrong, yet run ' + a + ', which quit early, scores ' + gap + ' higher than run ' + b + '. The model learns to fail fast.');
      }
    };
    hold(note, [says.dull, says.alone, says.gated, says.mixed, says.cheat(1, 8, '0.31')]);

    function mean(list) { return list.reduce(function (a, b) { return a + b; }, 0) / list.length; }
    function signed(value) { return value ? (value < 0 ? '−' : '+') + Math.abs(value).toFixed(2) : '0'; }

    function draw() {
      var won = mean(right.map(Number)), spread = Math.sqrt(won * (1 - won));
      var rivals = cost.filter(function (_, i) { return !isGated || right[i]; });
      var average = rivals.length ? mean(rivals) : 0;
      var isOn = spread > 0 && rivals.length > 1;   // 全对、全错的组不训练；只有一个对手也没得比
      var sums = [];   // 对错那一份，加上省算力这一份

      grid.style.setProperty('--mean', average / MOST * 100);
      grid.classList.toggle('alone', !isOn);
      rows.forEach(function (row, i) {
        row.button.textContent = right[i] ? t('做对', 'Right') : t('做错', 'Wrong');
        row.button.setAttribute('aria-pressed', String(right[i]));
        row.button.setAttribute('aria-label', t('第 ' + (i + 1) + ' 次，' + (right[i] ? '做对' : '做错') + '，点一下改', 'Run ' + (i + 1) + ', ' + (right[i] ? 'right' : 'wrong') + ', tap to flip'));
        row.spent.classList.toggle('in', !isGated || right[i]);
        var bonus = isOn && (!isGated || right[i]) ? Math.max(-1, Math.min(1, (average - cost[i]) / average)) : 0;
        row.bonus.style.left = 50 + Math.min(0, bonus) * 50 + '%';
        row.bonus.style.width = Math.abs(bonus) * 50 + '%';
        sums[i] = Number(((spread && (right[i] - won) / spread) + WEIGHT * bonus).toFixed(2));
        row.sum.textContent = signed(sums[i]);
      });

      var wrong = right.map(function (ok, i) { return ok ? -1 : i; }).filter(function (i) { return i >= 0; });
      var first = wrong[0], final = wrong[wrong.length - 1];
      if (!spread) note.textContent = says.dull;
      else if (isGated) note.textContent = rivals.length < 2 ? says.alone : says.gated;
      else if (wrong.length > 1) note.textContent = says.cheat(first + 1, final + 1, (sums[first] - sums[final]).toFixed(2));
      else note.textContent = says.mixed;
    }

    var play = player(figure, function (ms) {
      clock += ms;
      if (clock < 3600) return false;
      isGated = true;
      mark(true);
      draw();
      return true;
    });
    draw();
  }

  var demos = { lanes: lanes, file: file, cache: cache, pareto: pareto, reward: reward };
  document.querySelectorAll('.demo[data-demo]').forEach(function (figure) {
    if (demos[figure.dataset.demo]) demos[figure.dataset.demo](figure);
  });
})();

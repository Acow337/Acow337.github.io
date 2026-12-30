/* 所有页面共用：主题切换、文章页的语言切换链接、中文标题按词换行 */
(function () {
  var root = document.documentElement;
  var isEn = root.lang === 'en';
  var key = 'ruka-theme';
  var toggle = document.getElementById('theme-toggle');

  function label() {
    if (!toggle) return;
    var dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-label', dark ? (isEn ? 'Switch to light mode' : '切换到浅色模式') : (isEn ? 'Switch to dark mode' : '切换到深色模式'));
  }

  if (toggle) {
    label();
    toggle.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, root.dataset.theme); } catch (_) { /* 无痕模式下存不了，不影响切换 */ }
      label();
    });
  }

  // 文章页切换语言时，跳到同一篇文章的另一种语言
  var lang = document.getElementById('lang');
  var file = new URLSearchParams(window.location.search).get('file');
  if (lang && file) {
    var other = isEn ? file.replace('/en/', '/zh/') : file.replace('/zh/', '/en/');
    lang.href = lang.getAttribute('href') + '?file=' + encodeURIComponent(other);
  }

  // style.css 让标题和短句只在标点、空格处换行（word-break: keep-all），这里补两种断点 <wbr>：
  // 1. 中文标点后面。Safari 的 keep-all 不认中文标点，得明说；开头的“一、”除外
  // 2. 连续超过 8 个汉字时，两个字以上的词前面，免得一行放不下、标点单独落到下一行。
  //    浏览器词典会把“优化”这类词切成单字，所以单字一律跟着前一个词
  window.breakWords = function (root, selector) {
    var words = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
    var spots = /(\p{Script=Han}{9,}|[，。、：；？！）》」』”]+)/u;
    root.querySelectorAll(selector).forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) if (spots.test(walker.currentNode.data)) nodes.push(walker.currentNode);
      nodes.forEach(function (node) {
        var out = document.createDocumentFragment();
        var done = 0;
        node.data.split(spots).forEach(function (part, i) {
          var isRun = i % 2 === 1 && /^\p{Script=Han}/u.test(part);
          if (isRun && words) {
            Array.from(words.segment(part)).forEach(function (word) {
              if (word.index > 0 && word.segment.length > 1) out.append(document.createElement('wbr'));
              out.append(word.segment);
            });
          } else {
            out.append(part);
          }
          done += part.length;
          var isNumbering = part === '、' && done < 4;
          if (i % 2 === 1 && !isRun && !isNumbering && done < node.data.length) out.append(document.createElement('wbr'));
        });
        node.replaceWith(out);
      });
    });
  };
  window.breakWords(document, '.strip p, .about p, .rows .lead');
})();

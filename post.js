/* 文章页：取 Markdown，渲染正文、公式、代码，生成目录 */
(function () {
  var postPage = document.getElementById('post-page');
  var version = document.currentScript.src.split('?')[1];   // 演示文件跟着本文件的 ?v= 一起更新

  function detectLang() {
    return window.location.pathname.startsWith('/en/') ? 'en' : 'zh';
  }

  var lang = detectLang();
  var isEn = lang === 'en';

  function escapeHtml(text) {
    return String(text || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function parseFrontMatter(mdText) {
    var match = mdText.match(/^---\n([\s\S]*?)\n---\n?/);
    if (!match) return { meta: {}, content: mdText };

    var meta = {};
    match[1].split('\n').forEach(function (line) {
      var idx = line.indexOf(':');
      if (idx === -1) return;
      var key = line.slice(0, idx).trim();
      var value = line.slice(idx + 1).trim();
      meta[key] = value;
    });

    return { meta: meta, content: mdText.slice(match[0].length) };
  }

  function fallbackMarkdownToHtml(markdown) {
    var lines = (markdown || '').replace(/\r\n/g, '\n').split('\n');
    var out = [];
    var inCode = false;
    var codeLang = '';
    var inUl = false;
    var inOl = false;

    function closeLists() {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    }

    lines.forEach(function (line) {
      if (line.startsWith('```')) {
        closeLists();
        if (!inCode) {
          inCode = true;
          codeLang = line.slice(3).trim();
          out.push('<pre><code class="language-' + escapeHtml(codeLang || 'text') + '">');
        } else {
          inCode = false;
          out.push('</code></pre>');
        }
        return;
      }

      if (inCode) {
        out.push(escapeHtml(line) + '\n');
        return;
      }

      if (!line.trim()) {
        closeLists();
        out.push('');
        return;
      }

      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        closeLists();
        var lv = h[1].length;
        out.push('<h' + lv + '>' + escapeHtml(h[2]) + '</h' + lv + '>');
        return;
      }

      var ol = line.match(/^\d+\.\s+(.*)$/);
      if (ol) {
        if (!inOl) { closeLists(); inOl = true; out.push('<ol>'); }
        out.push('<li>' + escapeHtml(ol[1]) + '</li>');
        return;
      }

      var ul = line.match(/^[-*]\s+(.*)$/);
      if (ul) {
        if (!inUl) { closeLists(); inUl = true; out.push('<ul>'); }
        out.push('<li>' + escapeHtml(ul[1]) + '</li>');
        return;
      }

      closeLists();
      out.push('<p>' + escapeHtml(line) + '</p>');
    });

    closeLists();
    return out.join('\n');
  }

  function renderMarkdownToHtml(markdown) {
    if (window.marked) {
      window.marked.setOptions({ gfm: true, breaks: false, mangle: false, headerIds: false });
      return window.marked.parse(markdown || '');
    }
    return fallbackMarkdownToHtml(markdown);
  }

  function extractDisplayMathBlocks(markdown) {
    var text = String(markdown || '');
    var blocks = [];
    var out = '';
    var i = 0;

    while (i < text.length) {
      var start = text.indexOf('$$', i);
      if (start === -1) {
        out += text.slice(i);
        break;
      }

      out += text.slice(i, start);
      var end = text.indexOf('$$', start + 2);
      if (end === -1) {
        out += text.slice(start);
        break;
      }

      var expr = text.slice(start + 2, end);
      var token = 'KATEX_BLOCK_TOKEN_' + blocks.length;
      blocks.push({ token: token, expr: expr });
      out += '\n\n' + token + '\n\n';
      i = end + 2;
    }

    return { markdown: out, blocks: blocks };
  }

  function renderDisplayMathTokens(html, blocks) {
    var rendered = String(html || '');
    (blocks || []).forEach(function (item) {
      var expr = normalizeLatexForRendering(item.expr || '').trim();
      var katexHtml = '';
      if (window.katex) {
        try {
          katexHtml = '<div class="math-block-fallback">' + window.katex.renderToString(expr, {
            displayMode: true,
            throwOnError: false
          }) + '</div>';
        } catch (_) {
          katexHtml = '<div class="math-block-fallback">$$' + escapeHtml(item.expr || '') + '$$</div>';
        }
      } else {
        katexHtml = '<div class="math-block-fallback">$$' + escapeHtml(item.expr || '') + '$$</div>';
      }

      rendered = rendered
        .replaceAll('<p>' + item.token + '</p>', katexHtml)
        .replaceAll(item.token, katexHtml);
    });
    return rendered;
  }

  function normalizeLatexForRendering(text) {
    var normalized = text || '';
    // Common malformed delimiters that break KaTeX parsing.
    normalized = normalized
      .replace(/\\left\s*\{/g, '\\left\\{')
      .replace(/\\right\s*\}/g, '\\right\\}');

    // Normalize patterns like \mathcal{B}{t+1} to \mathcal{B}_{t+1}.
    normalized = normalized.replace(/\\mathcal\{([A-Za-z])\}\{([^{}]+)\}/g, '\\mathcal{$1}_{$2}');

    return normalized;
  }

  function sanitizeHtml(html) {
    if (window.DOMPurify) return window.DOMPurify.sanitize(html);
    return html;
  }

  function enhanceCodeBlocks() {
    postPage.querySelectorAll('pre code').forEach(function (block) {
      if (window.hljs) window.hljs.highlightElement(block);

      var pre = block.parentElement;
      if (!pre || pre.classList.contains('enhanced')) return;
      pre.classList.add('enhanced');

      var className = block.className || '';
      var langMatch = className.match(/language-([\w-]+)/i) || className.match(/lang-([\w-]+)/i);
      var langName = langMatch ? langMatch[1] : 'text';

      var toolbar = document.createElement('div');
      toolbar.className = 'code-toolbar';
      toolbar.innerHTML = '<span class="code-lang">' + escapeHtml(langName) + '</span><button class="copy-btn" type="button">' + (isEn ? 'Copy' : '复制') + '</button>';
      pre.parentNode.insertBefore(toolbar, pre);

      var copyBtn = toolbar.querySelector('.copy-btn');
      copyBtn.addEventListener('click', async function () {
        try {
          await navigator.clipboard.writeText(block.innerText);
          copyBtn.textContent = isEn ? 'Copied' : '已复制';
          setTimeout(function () { copyBtn.textContent = isEn ? 'Copy' : '复制'; }, 1200);
        } catch (_) {
          copyBtn.textContent = isEn ? 'Failed' : '复制失败';
          setTimeout(function () { copyBtn.textContent = isEn ? 'Copy' : '复制'; }, 1200);
        }
      });
    });
  }

  function renderMath() {
    function normalizeMathExpr(expr) {
      return String(expr || '')
        .replace(/\\left\s*\{/g, '\\left\\{')
        .replace(/\\right\s*\}/g, '\\right\\}')
        .replace(/\\mathcal\{([A-Za-z])\}\{([^{}]+)\}/g, '\\mathcal{$1}_{$2}');
    }

    function renderRemainingDisplayMath() {
      if (!window.katex) return;

      var walker = document.createTreeWalker(postPage, NodeFilter.SHOW_TEXT, {
        acceptNode: function (node) {
          if (!node.nodeValue || node.nodeValue.indexOf('$$') === -1) return NodeFilter.FILTER_REJECT;
          var parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          var tag = parent.tagName && parent.tagName.toLowerCase();
          if (['script', 'noscript', 'style', 'textarea', 'pre', 'code'].includes(tag)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      nodes.forEach(function (node) {
        var text = node.nodeValue;
        if (!text || text.indexOf('$$') === -1) return;

        var pattern = /\$\$([\s\S]+?)\$\$/g;
        var last = 0;
        var found = false;
        var frag = document.createDocumentFragment();
        var match;

        while ((match = pattern.exec(text)) !== null) {
          found = true;
          if (match.index > last) {
            frag.appendChild(document.createTextNode(text.slice(last, match.index)));
          }

          var holder = document.createElement('div');
          holder.className = 'math-block-fallback';
          var expr = normalizeMathExpr(match[1]).trim();
          try {
            holder.innerHTML = window.katex.renderToString(expr, {
              displayMode: true,
              throwOnError: false
            });
          } catch (_) {
            holder.textContent = '$$' + match[1] + '$$';
          }
          frag.appendChild(holder);
          last = pattern.lastIndex;
        }

        if (!found) return;
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
    }

    if (window.renderMathInElement) {
      window.renderMathInElement(postPage, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
        throwOnError: false
      });
      renderRemainingDisplayMath();
      return;
    }

    // Fallback when KaTeX auto-render is unavailable but katex core exists.
    if (!window.katex) return;

    function isEscaped(text, idx) {
      var slashCount = 0;
      for (var i = idx - 1; i >= 0 && text[i] === '\\'; i--) slashCount++;
      return slashCount % 2 === 1;
    }

    function splitMath(text) {
      var parts = [];
      var i = 0;
      while (i < text.length) {
        var displayStart = text.indexOf('$$', i);
        var inlineStart = text.indexOf('$', i);
        var start = -1;
        var isDisplay = false;

        if (displayStart !== -1 && !isEscaped(text, displayStart)) {
          start = displayStart;
          isDisplay = true;
        }
        if (inlineStart !== -1 && !isEscaped(text, inlineStart)) {
          if (start === -1 || inlineStart < start) {
            start = inlineStart;
            isDisplay = false;
          }
        }

        if (start === -1) {
          parts.push({ type: 'text', value: text.slice(i) });
          break;
        }

        if (start > i) parts.push({ type: 'text', value: text.slice(i, start) });

        var leftLen = isDisplay ? 2 : 1;
        var end = -1;
        var cursor = start + leftLen;
        var right = isDisplay ? '$$' : '$';
        while (cursor < text.length) {
          var pos = text.indexOf(right, cursor);
          if (pos === -1) break;
          if (!isEscaped(text, pos)) {
            end = pos;
            break;
          }
          cursor = pos + right.length;
        }

        if (end === -1) {
          parts.push({ type: 'text', value: text.slice(start) });
          break;
        }

        parts.push({ type: 'math', value: text.slice(start + leftLen, end), display: isDisplay });
        i = end + right.length;
      }

      return parts;
    }

    var walker = document.createTreeWalker(postPage, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || node.nodeValue.indexOf('$') === -1) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        var tag = parent.tagName && parent.tagName.toLowerCase();
        if (['script', 'noscript', 'style', 'textarea', 'pre', 'code'].includes(tag)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(function (node) {
      var parts = splitMath(node.nodeValue);
      if (!parts.some(function (p) { return p.type === 'math'; })) return;

      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (part.type === 'text') {
          frag.appendChild(document.createTextNode(part.value));
          return;
        }

        var holder = document.createElement(part.display ? 'div' : 'span');
        if (part.display) holder.className = 'math-block-fallback';
        try {
          holder.innerHTML = window.katex.renderToString(part.value, {
            displayMode: !!part.display,
            throwOnError: false
          });
        } catch (_) {
          holder.textContent = (part.display ? '$$' : '$') + part.value + (part.display ? '$$' : '$');
        }
        frag.appendChild(holder);
      });

      node.parentNode.replaceChild(frag, node);
    });

    renderRemainingDisplayMath();
  }

  function showDependencyNote() {
    var missing = [];
    if (!window.marked) missing.push('marked');
    if (!window.DOMPurify) missing.push('DOMPurify');
    if (!window.hljs) missing.push('highlight.js');
    if (!window.renderMathInElement) missing.push('KaTeX auto-render');

    if (!missing.length || !postPage) return;

    var note = document.createElement('div');
    note.className = 'render-note';
    note.textContent = isEn
      ? 'Note: Some rendering dependencies are not loaded (' + missing.join(', ') + '). Fallback rendering is enabled.'
      : '提示：部分渲染依赖未加载（' + missing.join(', ') + '），已启用兼容渲染。';
    postPage.prepend(note);
  }

  /* 左侧目录：取正文里的 h2，读到哪一节就标出哪一节 */
  function buildToc() {
    var toc = document.getElementById('toc');
    var heads = Array.from(postPage.querySelectorAll('.post-content h2'));
    if (!toc || heads.length < 3) return;

    var list = document.createElement('ol');
    var links = heads.map(function (h, i) {
      h.id = 's' + (i + 1);
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      var li = document.createElement('li');
      li.appendChild(a);
      list.appendChild(li);
      return a;
    });
    toc.replaceChildren(list);
    window.breakWords(toc, 'a');

    function mark() {
      var now = -1;
      heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < window.innerHeight * .4) now = i; });
      links.forEach(function (a, i) { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    window.addEventListener('scroll', mark, { passive: true });
    mark();
  }

  /* 顶部那一笔：读多少，画多长 */
  function trackProgress() {
    var bar = document.getElementById('progress');
    if (!bar) return;
    function draw() {
      var room = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (room > 0 ? Math.min(1, window.scrollY / room) : 0) + ')';
    }
    window.addEventListener('scroll', draw, { passive: true });
    window.addEventListener('resize', draw);
    draw();
  }

  /* 演示动画：front matter 里写 demos: 名字，正文排好之后就加载 /demos/名字.css 和 .js。
     正文里用 <figure class="demo" data-demo="…"> 占位，画什么由那个脚本决定 */
  function loadDemos(name) {
    if (!/^[\w-]+$/.test(name || '')) return;
    var path = '/demos/' + name;
    var query = version ? '?' + version : '';

    function fail() {
      postPage.querySelectorAll('.demo').forEach(function (figure) {
        var note = document.createElement('p');
        note.className = 'note';
        note.textContent = isEn ? 'The demo didn’t load. Refresh to try again.' : '演示没加载出来，刷新再试一次。';
        figure.prepend(note);
      });
    }

    // 演示要按排好的样式量尺寸，所以先等样式
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = path + '.css' + query;
    css.onerror = fail;
    css.onload = function () {
      var script = document.createElement('script');
      script.src = path + '.js' + query;
      script.onerror = fail;
      document.body.appendChild(script);
    };
    document.head.appendChild(css);
  }

  function showMissing() {
    document.title = (isEn ? 'Post not found' : '没有这篇文章') + ' · ruka';
    postPage.innerHTML = '<header class="post-header"><h1>' + (isEn ? 'This post isn’t here' : '没有这篇文章') + '</h1></header>' +
      '<p class="post-summary">' + (isEn ? 'It may have been taken down, or the link is incomplete.' : '它可能已经下线，或者链接不完整。') + '</p>';
  }

  async function loadPost() {
    if (!postPage) return;
    var params = new URLSearchParams(window.location.search);
    var file = params.get('file');

    // 只读本站 posts/ 下的文件，不替别的网址渲染内容
    if (!file || !/^\/posts\/[^?#]+\.md$/.test(file)) {
      showMissing();
      return;
    }

    try {
      var fileUrl = file + (file.indexOf('?') >= 0 ? '&' : '?') + 'v=20260531c';
      var res = await fetch(fileUrl, { cache: 'reload' });
      if (res.status === 404) {
        showMissing();
        return;
      }
      if (!res.ok) throw new Error('load failed: ' + res.status);
      var text = await res.text();
      var parsed = parseFrontMatter(text);
      var normalizedMarkdown = normalizeLatexForRendering(parsed.content || '');
      var extracted = extractDisplayMathBlocks(normalizedMarkdown);
      var rawHtml = renderMarkdownToHtml(extracted.markdown);
      var safeHtml = sanitizeHtml(rawHtml);
      var finalHtml = renderDisplayMathTokens(safeHtml, extracted.blocks);
      document.title = (parsed.meta.title || (isEn ? 'Post' : '文章')) + ' · ruka';

      postPage.innerHTML = [
        '<header class="post-header">',
        '  <h1>' + escapeHtml(parsed.meta.title || (isEn ? 'Untitled Post' : '未命名文章')) + '</h1>',
        '  <p class="meta">' + escapeHtml(parsed.meta.date || (isEn ? 'Unknown date' : '未知日期')) + (parsed.meta.readingTime ? ' · ' + escapeHtml(parsed.meta.readingTime) : '') + '</p>',
        parsed.meta.summary ? '  <p class="post-summary">' + escapeHtml(parsed.meta.summary) + '</p>' : '',
        '</header>',
        '<section class="post-content">' + finalHtml + '</section>'
      ].join('\n');

      var firstBodyH1 = postPage.querySelector('.post-content h1');
      if (firstBodyH1) firstBodyH1.remove();

      showDependencyNote();
      enhanceCodeBlocks();
      renderMath();
      buildToc();
      window.breakWords(postPage, '.post-header h1, .post-summary, .post-content h2, .post-content h3');
      loadDemos(parsed.meta.demos);
    } catch (e) {
      postPage.innerHTML = '<p class="note">' + (isEn ? 'The post didn’t load. Refresh to try again.' : '文章没加载出来，刷新再试一次。') + '</p>';
      console.error(e);
    }
  }

  trackProgress();
  loadPost();
})();

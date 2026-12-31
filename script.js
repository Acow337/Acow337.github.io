/* 首页的 Blog：读取 posts/manifest.<lang>.json，展示最新三篇，每篇配一幅 scenes.js 里的画 */
(function () {
  var postListEl = document.getElementById('post-list');
  var shown = 3;

  function detectLang() {
    if (window.location.pathname.startsWith('/en/')) return 'en';
    return 'zh';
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

  // “论文名：一句话”这样的标题，一行放不下就从冒号后面断开。后半句太长、自己也要折行的，照常排
  function titleHtml(title) {
    return escapeHtml(title).replace(/^(.+?(?:：|:(?= )))( ?)(.+)$/, function (all, head, space, tail) {
      var width = tail.replace(/[^\x00-\xff]/g, '00').length / 2;
      return width > 26 ? all : '<span>' + head + '</span>' + space + '<span>' + tail + '</span>';
    });
  }

  function toSortableDate(dateText) {
    var time = Date.parse(dateText || '');
    return Number.isNaN(time) ? 0 : time;
  }

  function postUrl(filePath) {
    return (isEn ? '/en/post.html' : '/post.html') + '?file=' + encodeURIComponent(filePath);
  }

  function renderPosts(posts) {
    if (!posts.length) {
      postListEl.innerHTML = '<p class="note">' + (isEn ? 'No posts yet.' : '还没有文章。') + '</p>';
      return;
    }

    postListEl.innerHTML = posts.map(function (post) {
      var meta = [post.date, post.readingTime].filter(Boolean).map(escapeHtml).join(' · ');
      return [
        '<article class="entry">',
        '  <div class="fig" data-art="' + escapeHtml(post.art || 'one') + '"></div>',
        '  <div class="text">',
        '  <h3><a href="' + escapeHtml(post.href) + '">' + titleHtml(post.title || (isEn ? 'Untitled post' : '未命名文章')) + '</a></h3>',
        post.summary ? '  <p class="lead">' + escapeHtml(post.summary) + '</p>' : '',
        '  <p class="meta">' + meta + '</p>',
        '  </div>',
        '</article>'
      ].join('');
    }).join('');
    window.breakWords(postListEl, 'h3 a, .lead');
    if (window.drawArt) window.drawArt(postListEl);   // 画没加载到，文章照样列出来
  }

  async function loadPostsFromMarkdown() {
    if (!postListEl) return;

    try {
      var manifestPath = '/posts/manifest.' + lang + '.json';
      var manifestRes = await fetch(manifestPath, { cache: 'no-cache' });
      if (!manifestRes.ok) throw new Error('manifest load failed: ' + manifestRes.status);
      var mdFiles = await manifestRes.json();

      var posts = await Promise.all(mdFiles.map(async function (filePath) {
        var normalized = filePath.startsWith('/') ? filePath : '/' + filePath;
        var res = await fetch(normalized, { cache: 'no-cache' });
        if (!res.ok) throw new Error('post load failed: ' + filePath);
        var text = await res.text();
        var parsed = parseFrontMatter(text);
        return {
          title: parsed.meta.title,
          date: parsed.meta.date,
          readingTime: parsed.meta.readingTime,
          summary: parsed.meta.summary,
          art: parsed.meta.art,
          href: postUrl((filePath.startsWith('/') ? filePath : '/' + filePath))
        };
      }));

      posts.sort(function (a, b) { return toSortableDate(b.date) - toSortableDate(a.date); });
      renderPosts(posts.slice(0, shown));
    } catch (error) {
      postListEl.innerHTML = '<p class="note">' + (isEn ? 'Failed to load posts. Check language manifests and markdown paths.' : '文章加载失败，请检查语言 manifest 与 Markdown 文件路径。') + '</p>';
      console.error(error);
    }
  }

  loadPostsFromMarkdown();
})();

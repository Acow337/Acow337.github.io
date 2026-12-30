/* 全部文章列表，支持分页 */
(function () {
  var postListEl = document.getElementById('full-post-list');
  var paginationEl = document.getElementById('pagination');
  var pageSize = 6;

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
      meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    });
    return { meta: meta, content: mdText.slice(match[0].length) };
  }

  function toSortableDate(dateText) {
    var time = Date.parse(dateText || '');
    return Number.isNaN(time) ? 0 : time;
  }

  function getPageFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var page = Number(params.get('page') || 1);
    return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  }

  function updatePageInQuery(page) {
    var url = new URL(window.location.href);
    if (page <= 1) url.searchParams.delete('page');
    else url.searchParams.set('page', String(page));
    window.history.replaceState({}, '', url.toString());
  }

  function postUrl(filePath) {
    return (isEn ? '/en/post.html' : '/post.html') + '?file=' + encodeURIComponent(filePath);
  }

  function renderPosts(posts) {
    if (!postListEl) return;
    postListEl.innerHTML = posts.map(function (post) {
      var meta = [post.date, post.readingTime].filter(Boolean).map(escapeHtml).join(' · ');
      return [
        '<a class="entry" href="' + escapeHtml(post.href) + '">',
        '  <p class="meta">' + meta + '</p>',
        '  <div class="text">',
        '    <h2>' + escapeHtml(post.title || (isEn ? 'Untitled post' : '未命名文章')) + '</h2>',
        post.summary ? '    <p class="lead">' + escapeHtml(post.summary) + '</p>' : '',
        '  </div>',
        '  <span class="go" aria-hidden="true"></span>',
        '</a>'
      ].join('');
    }).join('');
    window.breakWords(postListEl, 'h2, .lead');
  }

  function renderPagination(totalPages, currentPage, onPageChange) {
    if (!paginationEl) return;
    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    var prevText = isEn ? 'Previous' : '上一页';
    var nextText = isEn ? 'Next' : '下一页';

    var parts = [];
    parts.push('<button ' + (currentPage === 1 ? 'disabled' : '') + ' data-page="' + (currentPage - 1) + '">' + prevText + '</button>');
    for (var p = 1; p <= totalPages; p++) {
      parts.push('<button class="' + (p === currentPage ? 'active' : '') + '" data-page="' + p + '">' + p + '</button>');
    }
    parts.push('<button ' + (currentPage === totalPages ? 'disabled' : '') + ' data-page="' + (currentPage + 1) + '">' + nextText + '</button>');

    paginationEl.innerHTML = parts.join('');
    paginationEl.querySelectorAll('button[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = Number(btn.getAttribute('data-page'));
        if (Number.isFinite(next)) onPageChange(next);
      });
    });
  }

  async function loadAndRenderAllPosts() {
    if (!postListEl) return;
    try {
      var manifestPath = '/posts/manifest.' + lang + '.json';
      var manifestRes = await fetch(manifestPath, { cache: 'no-cache' });
      if (!manifestRes.ok) throw new Error('manifest load failed: ' + manifestRes.status);
      var mdFiles = await manifestRes.json();

      var allPosts = await Promise.all(mdFiles.map(async function (filePath) {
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
          href: postUrl((filePath.startsWith('/') ? filePath : '/' + filePath))
        };
      }));

      allPosts.sort(function (a, b) { return toSortableDate(b.date) - toSortableDate(a.date); });

      function goToPage(page) {
        var totalPages = Math.max(1, Math.ceil(allPosts.length / pageSize));
        var safePage = Math.min(Math.max(page, 1), totalPages);
        var start = (safePage - 1) * pageSize;
        var pagePosts = allPosts.slice(start, start + pageSize);
        renderPosts(pagePosts);
        renderPagination(totalPages, safePage, goToPage);
        updatePageInQuery(safePage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      goToPage(getPageFromQuery());
    } catch (error) {
      postListEl.innerHTML = '<p class="note">' + (isEn ? 'Failed to load posts. Check language manifests and markdown paths.' : '文章加载失败，请检查语言 manifest 与 Markdown 文件路径。') + '</p>';
      if (paginationEl) paginationEl.innerHTML = '';
      console.error(error);
    }
  }

  loadAndRenderAllPosts();
})();

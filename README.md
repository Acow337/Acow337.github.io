# ruka 个人主页

首屏是几个知识库网站的入口，下面是 Blog。纯静态，没有构建步骤，直接部署到 GitHub Pages。

设计只有一个主意：从一画起。首屏的「一」依次穿过四个知识库，到 Blog 托住最下面那幅画，最后收成一个句号。页面本身只用黑白，颜色都来自知识库的画。

## 本地预览

在项目根目录运行：

```bash
python3 -m http.server 8080
```

然后打开：

```text
http://localhost:8080
```

## 目录结构

```text
.
├── index.html               # 首页
├── kb.html                  # 全部知识库
├── blog.html                # 全部文章
├── post.html                # 文章页
├── en/                      # 英文页面，结构相同
├── style.css                # 全站样式，颜色变量分浅色、深色两套
├── scenes.js                # 首页和知识库列表的画：字形、知识库场景、每篇文章的画
├── site.js                  # 所有页面共用：主题切换、文章页的语言链接
├── script.js                # 首页的 Blog 列表
├── blog.js                  # 全部文章列表与分页
├── post.js                  # 文章页：Markdown、公式、代码、目录、阅读进度
├── rss.xml                  # RSS 订阅源（手动维护，新增文章时加一条）
├── demos/                   # 文章里的演示，一篇一个 css 和一个 js
├── posts
│   ├── manifest.<lang>.json # 文章清单，由脚本生成
│   └── <lang>/*.md          # 文章文件（带 front matter）
├── scripts
│   ├── deploy.sh            # 一键部署脚本（会先自动生成 manifest）
│   └── generate_manifest.py # 自动生成 posts/manifest.<lang>.json
└── .github
    └── workflows
        └── deploy-pages.yml # GitHub Actions 自动部署
```

## 已接入真实链接

- GitHub: `https://github.com/Acow337`
- 邮箱: `mailto:yzjin2001@qq.com`
- RSS: `/rss.xml`

## 知识库入口

首屏只放前四个知识库，每个面板是一个 `<a class="kb">`，链接到对应的网站。首屏的「更多」打开 `kb.html`，那里列出全部知识库，每行是一个 `<a class="entry">`。

改标题、简介或链接时，`kb.html` 和 `en/kb.html` 都要改；首屏上有的，还要改两个首页。文案里的 `<wbr />` 标出允许换行的位置，不会显示出来。

新增一个知识库：

1. 在 `kb.html` 和 `en/kb.html` 里复制一段 `<a class="entry">`，改网址、名字、标题和简介。没有画就去掉 `data-art`，那一格会先画一条「一」
2. 想给它配一幅画，就在 `scenes.js` 里照文件开头的约定画一个场景，登记到 `art`，再给那一行的 `.thumb` 加 `data-art="名字"`。画的哪一段露出来，由 `style.css` 里 `.thumb[data-art="名字"]` 的 `--a`、`--y` 决定，600px 以下另有一组
3. 想换到首屏上，就在两个首页里把其中一个面板改成 `<a class="kb kb-名字" data-art="名字" href="网址">`，并在 `style.css` 里给它的 `.cap` 配底色和文字色，用 `--d` 设定这段线何时开始画。主线从左边缘进、右边缘出，两头的高度要和左右邻居对上，线才接得上

## 改了样式或脚本之后

页面用 `?v=数字` 引用本站的 css 和 js，免得访客拿到旧缓存。改过这些文件，就运行一次：

```bash
perl -pi -e "s/\?v=\d+\"/?v=$(date +%Y%m%d%H%M)\"/" *.html en/*.html
```

## 文章来源：Markdown 文件

首页的 Blog 会自动读取 `posts/manifest.<lang>.json` 中列出的 `.md` 文件，展示最新 3 篇，每篇左边配一幅画。「更多」打开 `blog.html`，那里有全部文章。

点击首页文章标题会进入 `post.html`，并在网页中渲染 Markdown 内容（不是直接打开原始 .md 文件）。

### Markdown 格式示例

```md
---
title: 文章标题
date: 2026-05-30
readingTime: 5 min
summary: 一句话摘要
tags: HarnessEngineering, Evaluation
art: loop
---

# 正文标题

正文内容...
```

### 新增文章步骤

1. 在 `posts/zh/` 新建一个 `.md` 文件，英文版放 `posts/en/`，文件名相同
2. 按上面的 front matter 填写元数据
3. 运行自动生成脚本更新清单：

```bash
python3 scripts/generate_manifest.py
```

4. 提交并部署


### 自动生成 manifest

```bash
python3 scripts/generate_manifest.py
```

脚本会扫描 `posts/<lang>/*.md`，按 front matter 的 `date` 倒序生成 `posts/manifest.<lang>.json`。

### 首页上文章的画

在 front matter 里写 `art: 名字`，首页就会在这篇文章左边画上 `scenes.js` 里的那幅。现在有 `loop`（外循环）和 `context`（会改自己的文件）。不写 `art`，就先画一条「一」。

想画一幅新的，在 `scenes.js` 的「Blog」一节里照着写一个函数，登记到 `art`：

1. 画布是 585 × 164。图形放在正中 164 × 164 以内，字放在两边
2. 底线粗 12，贴着下边。这篇排到最后一位时，底线会正好压在主线上
3. 颜色只用 `currentColor`、`var(--bg)` 和 `var(--hot)`，深色模式就不用另外处理
4. 动画写成 SVG 自带的 `<animate>`，滚出屏幕会自动停。系统开启“减少动态效果”时停在第 1.4 秒，这一刻要看得懂

### 文章里的演示

文章里可以放能动手的演示，例子见 `demos/clm.js`。

1. 在 front matter 里加一行 `demos: 名字`，文章页就会加载 `/demos/名字.css` 和 `/demos/名字.js`
2. 正文里留好位置，图注写在里面。脚本按 `data-demo` 找到它，把演示画在图注上面：

```html
<figure class="demo" data-demo="cache"><figcaption>图 3：……</figcaption></figure>
```

3. 中英文共用一份脚本，按页面语言换文案
4. 系统开启“减少动态效果”时不自动播放，直接显示结果
5. 演示和 `post.js` 共用一个 `?v=` 版本号，改了演示也要更新它

## 深色模式

- 默认跟随系统主题
- 点击右上角按钮可手动切换
- 主题偏好保存在浏览器 `localStorage`

## 窄屏布局

- 导航只有三项，任何宽度都直接显示，没有折叠菜单
- 960px 以下，「从一画起」独占一行，「一」画到屏幕右边
- 960px 以下，首屏的「更多」移到面板下面；两个列表页的小字移到标题上方
- 960px 以下，文章的画缩小，放在标题左边，只留图形不带字；文章页不显示目录
- 600px 以下，知识库面板变成两列
- 系统开启“减少动态效果”时，动画全部停住

## 部署方式

### 方式 A：手动脚本部署到 `gh-pages`

```bash
bash scripts/deploy.sh
```

> 脚本会：检查分支 -> git add/commit -> push 到当前分支（建议 `gh-pages`）

### 方式 B：GitHub Actions 自动部署（推荐）

已提供 `.github/workflows/deploy-pages.yml`。

1. 推送代码到仓库
2. 在 GitHub 仓库设置中启用 Pages（Source 选 **GitHub Actions**）
3. 每次 push 到 `main` 或 `gh-pages` 时自动发布


## 文章页能力

- 左侧目录标出正在读的小节，顶部的线随阅读进度变长
- 公式渲染（KaTeX，支持 `$...$` 与 `$$...$$`）
- 代码块高亮 + 语言标签 + 一键复制


- `blog.html` 展示完整文章列表并支持分页。


## 多语言（i18n）结构

当前已支持：
- 中文站点：`/`（`index.html / kb.html / blog.html / post.html`）
- 英文站点：`/en/`（`en/index.html / en/kb.html / en/blog.html / en/post.html`）

文章按语言目录存放：
- `posts/zh/*.md`
- `posts/en/*.md`

Manifest 自动生成：
- `posts/manifest.zh.json`
- `posts/manifest.en.json`

### 新增语言（可扩展）

以新增 `ja` 为例：

1. 新建页面目录：`ja/index.html`、`ja/kb.html`、`ja/blog.html`、`ja/post.html`
2. 新建文章目录：`posts/ja/`
3. 写入对应语言文章 markdown
4. 运行：

```bash
python3 scripts/generate_manifest.py
```

会自动生成 `posts/manifest.ja.json`，页面脚本会按路径语言读取对应 manifest。

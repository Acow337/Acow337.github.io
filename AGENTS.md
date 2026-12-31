# AGENTS.md

## 博客更新流程（Acow337.github.io）

本仓库是静态个人主页：首屏是知识库网站的入口，下面是 Blog。Blog 由 `posts/<lang>/*.md` + `posts/manifest.<lang>.json` 驱动。

### 1) 写文章

1. 在 `posts/zh/` 新建 Markdown 文件，例如：
   - `posts/zh/2026-06-01-my-post.md`
2. 文件使用 front matter：

```md
---
title: 文章标题
date: 2026-06-01
readingTime: 5 min
summary: 一句话摘要
tags: TagA, TagB
---

# 正文标题

正文内容...
```

### 2) 自动生成文章清单

运行：

```bash
python3 scripts/generate_manifest.py
```

脚本会自动扫描 `posts/<lang>/*.md`，按 `date` 倒序生成 `posts/manifest.<lang>.json`。

> 注意：front matter 里建议填写标准日期（如 `2026-06-01`），否则会被排到最后。

首页点击文章后会跳转到 `post.html?file=...`，在网页内渲染 Markdown 正文。

### 3) 本地预览

```bash
python3 -m http.server 8080
```

打开 `http://localhost:8080` 检查：
- 首页文章是否正常加载
- 深色模式是否可切换
- 手机宽度下首屏和导航是否正常

### 4) 提交并推送（SSH）

仓库已配置 SSH 远端：
- `origin = git@github.com:Acow337/Acow337.github.io.git`

发布命令：

```bash
git add -A
git commit -m "update: add new post"
git push origin gh-pages
```

### 5) 线上检查

访问：
- `https://acow337.github.io/`

若未立即生效，等待 1~5 分钟后刷新（可强刷）。

---

## 常见问题

### Q1: 首页提示“文章加载失败”
- 先运行 `python3 scripts/generate_manifest.py`
- 检查 `posts/manifest.<lang>.json` 是否是合法 JSON
- 检查路径与文件名是否一致（含大小写）

### Q2: push 失败（鉴权问题）
- 确认远端是 SSH：`git remote -v`
- 如需改回 SSH：

```bash
git remote set-url origin git@github.com:Acow337/Acow337.github.io.git
```

### Q3: GitHub Pages 还是旧页面
- 仓库 Settings → Pages 检查 Source
- 如使用分支部署，确保是 `gh-pages / root`
- 如使用 Actions，检查 workflow 是否成功


## 文章页能力

- 目录和正文二八开：目录占 20%，标出正在读的小节；正文一行最多 52 个汉字。顶部的线随阅读进度变长
- 公式渲染（KaTeX，支持 `$...$` 与 `$$...$$`）
- 代码块高亮 + 语言标签 + 一键复制
- 文章里可以放能动手的演示，文件在 `demos/`，写法见 README「文章里的演示」


- `blog.html` 展示完整文章列表并支持分页。

### Q4: GitHub Actions 部署报错 `Missing environment`
- 现象：Actions 里 `Deploy to GitHub Pages` 失败，提示：`HttpError: Missing environment`
- 原因：`.github/workflows/deploy-pages.yml` 的 `deploy` job 没有配置 `environment: github-pages`
- 解决：在 `jobs.deploy` 下添加：

```yaml
environment:
  name: github-pages
  url: ${{ steps.deployment.outputs.page_url }}
```

- 修复后可用 badge 快速确认：
  - `https://github.com/Acow337/Acow337.github.io/actions/workflows/deploy-pages.yml/badge.svg`
  - 标题应为 `Deploy Pages - passing`

## 首页与设计约定

- 首屏只放前四个知识库，每个 `a.kb` 链接到一个网站，画在 `scenes.js` 里。全部知识库都列在 `kb.html`，它和 `blog.html` 共用一套列表样式（`style.css` 的「列表页」一节）。新增或修改入口见 README「知识库入口」。
- 整站只有一条主线：首屏的「一」依次穿过每个面板，到 Blog 托住最下面那幅画，最后收成句号。新场景的进线高度要等于左邻居的出线高度。
- 首页的 Blog 最多放三篇，每篇左边配一幅画：front matter 写 `art: 名字`，画法见 README「首页上文章的画」。
- 页面本身只用黑白，颜色只出现在知识库的画里。浅色、深色两套值都写在 `style.css` 开头。
- 改了 css 或 js，要更新页面里的 `?v=` 版本号，命令见 README「改了样式或脚本之后」。

## 新文章发布前的内容优化标准（必做）

每次新增文章（`posts/<lang>/*.md`）后，发布前都必须按以下两类步骤优化：

### 1) 公式优化（Markdown 可解析）

- 全文改成标准 KaTeX 友好的写法：
  - 行内公式：`$...$`
  - 块级公式：`$$...$$`
- 把核心估算关系统一成清晰公式（例如：`6NT`、`Time = 6NT/(GPη)`、内存拆分公式等）
- 避免把公式写在代码块里（代码块中的公式不会被 KaTeX 渲染）

### 2) 内容优化（可读性更强）

- 结构重构为：**问题 → 公式 → 解释 → 落地流程 → TL;DR**
- 增加章节层次与工程化结论
- 去掉冗余叙述，保留关键结论与可直接套用的步骤

### 3) 发布前检查清单

- [ ] 公式在 `post.html` 中能正确渲染
- [ ] 标题、摘要、日期、标签齐全（front matter 完整）
- [ ] 文章可直接给出“可执行的估算/实践步骤”
- [ ] 运行 `python3 scripts/generate_manifest.py`
- [ ] 本地预览无异常后再提交与发布


## 多语言发布约定（必做）

- 中文页面：`/`，英文页面：`/en/`
- 文章目录按语言拆分：`posts/<lang>/*.md`
- 发布前必须运行：

```bash
python3 scripts/generate_manifest.py
```

并确认 `posts/manifest.<lang>.json` 已更新。

新增语言流程（例如 `ja`）：
1. 增加 `ja/index.html`、`ja/kb.html`、`ja/blog.html`、`ja/post.html`
2. 增加 `posts/ja/*.md`
3. 运行 manifest 生成脚本
4. 本地预览并发布

## 发布与仓库同步约定（必做）

每次修改站点后，必须执行完整同步流程，不允许只做本地修改：

1. `git add ...`
2. `git commit -m "..."`
3. `git push origin gh-pages`

即：**改动 + 部署 + GitHub 仓库同步** 必须在同一轮完成。

## 新博客多语言与公式规范（必做）

每次新增博客后，必须同步完成以下步骤：

1. **自动转换到其它语言**
   - 至少保证 `zh` 与 `en` 双语版本同步。
   - 新文先落在 `posts/zh/*.md`，再生成 `posts/en/*.md` 对应翻译版本。
   - 后续新增语言（如 `ja`）时，也按同样规则补齐 `posts/<lang>/*.md`。

2. **公式统一为 LaTeX 表达**
   - 行内公式必须使用：`$...$`
   - 块级公式必须使用：`$$...$$`
   - 禁止使用伪公式或普通文本替代（例如 `a/b` 直接裸写在正文中表达公式关系）。
   - 禁止把需要渲染的公式放在代码块中。

3. **发布前校验**
   - 逐语言页面检查公式是否正确渲染。
   - 运行 `python3 scripts/generate_manifest.py`，确认多语言 manifest 已更新。
   - 完成提交并 `git push origin gh-pages`。

## LaTeX 渲染遗漏复盘（必读）

针对已出现的公式渲染遗漏，后续新增/改写文章必须遵守：

1. **块公式只用 `$$...$$`**
   - 不再使用 `\[ ... \]`，避免在当前 Markdown 渲染链路中被当作普通转义。

2. **行内公式统一用 `$...$`**
   - 统一分隔符，减少渲染分支差异。

3. **严禁引入隐藏控制字符**
   - 特别是在英文翻译或脚本替换后，检查是否出现不可见控制字符（会导致 `\tau`、`\text`、`\big`、`\nexists` 等命令损坏）。

4. **公式命令保真检查**
   - 发布前抽检关键命令是否完整：`\mathcal`、`\lambda`、`\mu`、`\tau`、`\text{}`、`\big()` 等。

5. **发布前双语渲染验收**
   - 中文与英文页面都要实际打开检查（不是只看 markdown 文本）。
   - 发现一侧异常，必须同步修两侧版本并重新发布。

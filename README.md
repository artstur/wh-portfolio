# WH 主页

使用 Hugo Extended 构建，按 Celia 主页的方式组织内容、共享模板、资源和页面交互。

## 本地运行

需要 [Hugo Extended](https://gohugo.io/installation/)。CI 使用 Hugo 0.168.0。

```sh
hugo server --bind 127.0.0.1 --port 1314
```

打开 <http://localhost:1314/>。「我的工作方法」位于 <http://localhost:1314/approach/>，「我的职业经历」位于 <http://localhost:1314/timeline/>。

## 维护内容

| 页面 | 内容来源 | 模板 |
| --- | --- | --- |
| 首页 | `content/_index.md`、`data/archive.json` | `layouts/index.html` |
| 我的工作方法 | `content/approach/_index.md` | `layouts/archive/themes.html` |
| 我的职业经历 | `content/story.md`、`content/event/*.md` | `layouts/archive/story.html` |
| 履历详情 | `content/event/<slug>.md` | `layouts/event/single.html` |
| 协作详情 | `content/approach/<slug>.md` | `layouts/_default/single.html` |
| Contact | `content/contact.md` | `layouts/_default/single.html` |

履历按 front matter 中的 `year` 倒序排列，每年一条；摘要、正文和配图在时间线长页中展开，独立详情页仍保留。工作方法卡片按协作详情的 `weight` 排序，配图由详情的 `image` 指定。

所有页面共用 `layouts/_default/baseof.html` 和 `layouts/partials/site-header.html`。档案页导航和可复用模板位于 `layouts/partials/archive/`，参考站样式在 `assets/css/archive.css`，交互在 `assets/js/archive*.js`，字体和图片在 `static/archive/`。页面由 Hugo 生成，浏览器用原生 JavaScript 处理动画和交互。

## 构建和发布

```sh
HUGO_ENVIRONMENT=production HUGO_ENV=production hugo --minify
```

产物位于 `public/`，正式地址是 <https://wenhao.sh/>。首次发布时，在仓库 Settings → Pages 将 Source 设为 GitHub Actions，将 Custom domain 设为 `wenhao.sh`，并配置对应的 DNS 记录。推送到 `main` 后，GitHub Actions 使用 Pages 返回的地址构建。

维护约定见 [AGENTS.md](AGENTS.md)。

# WH 主页

基于 Hugo Extended 的个人静态站点，按 Celia 主页的方式组织内容、共享模板、资源和页面交互。站点不需要 Node.js 构建链、数据库或后端服务。

## 环境准备

- Git。
- [Hugo Extended](https://gohugo.io/installation/)，建议与 CI 当前的 0.168.0 版本保持一致。

```sh
hugo version
git clone git@github.com:artstur/wh-portfolio.git
cd wh-portfolio
```

`hugo version` 的输出应包含 `extended`，否则样式资源可能无法正常处理。

## 本地预览

```sh
hugo server --bind 127.0.0.1 --port 1314
```

打开 <http://localhost:1314/>。常用页面：

- 我的工作方法：<http://localhost:1314/approach/>
- 我的职业经历：<http://localhost:1314/timeline/>

## 维护内容

| 页面 | 内容来源 | 模板 |
| --- | --- | --- |
| 首页 | `content/_index.md`、`data/archive.json` | `layouts/index.html` |
| 我的工作方法 | `content/approach/_index.md` | `layouts/archive/themes.html` |
| 我的职业经历 | `content/story.md`、`content/event/*.md` | `layouts/archive/story.html` |
| 履历详情 | `content/event/<slug>.md` | `layouts/event/single.html` |
| 协作详情 | `content/approach/<slug>.md` | `layouts/_default/single.html` |
| Contact | `content/contact.md` | `layouts/_default/contact.html` |

### 更新履历

1. 在 `content/event/` 中编辑对应年份的 Markdown 文件；新增年份时，沿用现有文件的 JSON front matter。
2. 使用 `year` 控制时间线中的年份和倒序排列，每年一条；`title`、`description` 和 `image` 分别提供标题、摘要和配图。
3. 正文使用 Markdown，可添加段落、列表和图片。图片放在 `static/archive/media/`，正文通过 `/archive/media/<文件名>` 引用。

时间线长页会展开摘要、正文和配图，独立详情页仍会保留。

### 更新工作方法

1. 在 `content/approach/` 中新增或编辑协作详情，沿用现有文件的 front matter，并保留 `layout`、`archive_page` 等模板字段。
2. 使用 `weight` 控制列表顺序（数值越小越靠前），`description` 控制列表摘要，`image` 指定列表配图。
3. 保存后，文章会自动出现在「我的工作方法」列表中，无需额外添加导航入口。

### 共用模板与资源

所有页面共用 `layouts/_default/baseof.html` 和 `layouts/partials/site-header.html`。档案页导航和可复用模板位于 `layouts/partials/archive/`，参考站样式位于 `assets/css/archive.css`，交互脚本位于 `assets/js/archive*.js`，字体和图片位于 `static/archive/`。页面由 Hugo 生成，浏览器使用原生 JavaScript 处理动画和交互。

## 验证变更

纯文档变更至少运行：

```sh
git diff --check
```

站点内容、模板、样式或交互变更还需运行生产构建，并检查模板转义异常：

```sh
HUGO_ENVIRONMENT=production HUGO_ENV=production hugo --minify
rg -n 'ZgotmplZ' public -g '*.html'
```

第二条命令应无输出。涉及布局或交互时，还需在本地预览中检查桌面、窄屏、键盘操作和相关链接。`public/`、`resources/` 和 `.hugo_build.lock` 均为生成物，不要提交。

## 构建与发布

推送到 `main` 后，`.github/workflows/hugo.yml` 会使用 GitHub Pages 返回的地址构建并部署，也可以在 Actions 中手动触发。正式地址为 <https://wenhao.sh/>。

首次发布时，在仓库 Settings → Pages 将 Source 设为 GitHub Actions，将 Custom domain 设为 `wenhao.sh`，并配置对应的 DNS 记录。本地构建成功不代表线上发布完成，应在 Actions 中确认部署结果。

维护与协作约定见 [AGENTS.md](AGENTS.md)。

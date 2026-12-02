# AI 协作与维护指南

本文件适用于本仓库中的所有 AI 协作，目标是让这个个人站点长期保持**内容可信、结构清晰、易于维护**。README.md 面向所有维护者，本文件只保留稳定、可执行的协作约束；避免在两处重复维护同一套说明。

## 1. 开始之前

- 先读 [README.md](README.md)，再检查当前配置、模板和相近实现。代码与命令输出是事实来源，不凭旧模板、其他项目经验或记忆推断现状。
- 动手前查看工作区状态，保护已有未提交修改；不覆盖、回滚或格式化无关文件。
- 先明确页面、内容、样式和交互的受影响范围，优先检索并复用现有实现，再开始修改。
- 这是 Hugo Extended 静态站点：无 Node 构建链、数据库或后端；共享模板结构参考 [celia-portfolio](https://github.com/artstur/celia-portfolio)，Hugo 管道处理本地 CSS、SCSS 及原生 JavaScript，主要页面使用本地字体和图片。本地运行、部署和内容维护的完整步骤见 README.md；CI 的 Hugo 版本以 `.github/workflows/hugo.yml` 为准。
- 未经明确要求，不提交、不推送、不部署，也不升级 Hugo、依赖或 CI 配置。

## 2. 变更原则

- 做**最小且完整**的改动：解决当前需求及直接关联问题，不顺手重构、改名、清理或调整无关页面。
- 遵循现有目录、命名、样式和代码约定；优先复用组件与参数，避免重复模板、页面专用分支、冗余样式和隐式耦合。
- 不为局部需求引入新框架、构建工具或依赖（包括 CSS 框架和 JS 库）。确有必要时，先说明收益、维护成本、替代方案和影响范围。
- 不把实验代码、临时调试、个人路径、本机配置或密钥写入仓库；不提交 `public/`、`resources/`、`.hugo_build.lock` 等生成物。
- 涉及公开内容、视觉风格或信息架构的大幅调整时，先说明方案；不确定的事实先核实，不编造经历、技能、项目数据或成果。

## 3. 个人站点内容

- 首页、工作方式、工作经历和详情使用 Hugo 静态生成。履历在 `content/event/`，按 `year` 排序。工作方式入口读取 `content/approach/` 的协作详情，按 `weight` 排序。
- 除非站长明确要求，不新增导航或其他入口。
- 文案具体、克制、真实，不公开敏感材料、内部链接或未授权信息。新增页面或改动标题、URL 时，同步检查站内链接和 sitemap。

## 4. Hugo 内容与模板

适用于 `content/**/*.md` 与 `layouts/**/*.html`。

| 内容 | 模板 |
| --- | --- |
| `content/_index.md` | `layouts/index.html` |
| `content/themes.md` | `layouts/archive/themes.html` |
| `content/story.md` | `layouts/archive/story.html` |
| `content/event/*.md` | `layouts/event/single.html` |
| `content/approach/*.md` | `layouts/_default/single.html` |

`content/approach/_index.md` 只组织协作文章，不生成分区总览页。

- 所有页面复用 `layouts/_default/baseof.html`；确有个性化需求时优先扩展现有部分参数，不要复制共享骨架。
- 站点语言属性使用 `site.Language.Locale`。
- 动态拼接 `style` 时使用安全属性输出，避免 Hugo 将其过滤为 `ZgotmplZ`：

  ```go-html-template
  <div {{ printf "style=%q" $style | safeHTMLAttr }}></div>
  ```

  不要写成 `<div style="{{ $style }}"></div>`。

## 5. 样式与交互

- 档案页面使用 `assets/css/archive.css`，协作详情页使用 `assets/scss/style.scss`。交互脚本位于 `assets/js/archive*.js`，由 Hugo 压缩并添加内容指纹。
- 保持视觉克制、统一，检查间距、层级、对齐、响应式布局、状态反馈和可读性。修改公共页脚、颜色或组件时，检查所有复用页面。
- 保留 skip link 和可见焦点，新增交互必须可用键盘操作。

## 6. 验证与交付

仓库没有自动化测试。根据变更范围选择验证，不把未执行的检查写成已通过。

### 站点变更

1. 运行生产构建：

   ```sh
   HUGO_ENVIRONMENT=production HUGO_ENV=production hugo --minify
   ```

2. 检查构建产物中不存在 `ZgotmplZ`：

   ```sh
   rg -n 'ZgotmplZ' public -g '*.html'
   ```

3. 检查变更页面及共用组件影响到的页面，至少覆盖桌面和窄屏。涉及导航或布局时，本地 `hugo server` 后验证键盘操作、焦点和详情页链接。时间线还需检查滚轮、拖动、移动端滑动和详情返回后的阶段定位。
4. 涉及 URL、元数据或部署配置时，额外检查生成 HTML、内部链接及 CI 结果。

本地构建只证明静态生成成功，不代表线上已发布或交互验收通过。无法执行的检查要明确说明原因和剩余风险。

### 纯文档变更

检查命令、路径、链接和 Markdown 结构是否与仓库一致，并运行 `git diff --check`；无需为了文档修改执行浏览器验收。

### Git 历史约定

- 整个仓库只保留一个 commit；后续改动一律 amend 到这个唯一 commit 上，不新增 commit：

  ```sh
  git add -A
  git commit --amend -m "..."
  ```

- 提交信息沿用 Conventional Commits，例如 `fix(nav): ...`、`feat(resume): ...`；amend 时同步更新信息，让它覆盖当前仓库的整体状态。
- 需要推送时使用 `git push --force-with-lease`，让远端同样保持单一 commit；不用 `git rebase -i`、squash 或新建分支绕开这条约定。
- 只有被要求提交时才执行 amend；未经明确要求不推送、不部署。

### 完成前

- 审查最终 diff，确认没有误改、调试残留、生成物或无关格式化。
- 若运行方式、目录结构或长期约定发生变化，同步更新 README.md 或本文件；不要把一次性排查过程写入长期文档。
- 交付时简要说明：改了什么、实际验证了哪些内容、哪些尚未验证或需要后续处理。

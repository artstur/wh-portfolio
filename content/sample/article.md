---
title: "示例文章：图为主的长文版式"
layout: article
archive_page: approach
back: "/approach/"
description: "这是预览版式用的示例页，不是真实内容；看完可以整个删掉。"
---

## 一张满栏宽图

正文段落。图默认占满正文栏，比 40rem 的文字栏宽，架构图的标注更容易看清。

{{< figure src="/archive/media/home-highlands-4k.jpg" alt="示例图：占位用的风景照" caption="示例宽图：默认满栏宽度" link="/archive/media/home-highlands-4k.jpg" width="5024" height="3360" loading="lazy" >}}

## 一张和文字同宽的图

{{< figure src="/archive/media/cat-scuola.jpg" alt="示例图：占位用的课堂照片" caption="示例窄图：class 设为 is-text，和文字同宽" class="is-text" link="/archive/media/cat-scuola.jpg" width="1200" height="800" loading="lazy" >}}

### 小节标题、列表与引用

- 一个要点
- 另一个要点
  - 嵌套要点

> 一段引用：自己的原话或外部原文（注明出处）。

行内代码 `hugo server`，以及代码块：

    hugo server --bind 127.0.0.1 --port 1314 --renderToMemory --disableFastRender

## 第三节

1. 有序列表第一项
2. 有序列表第二项

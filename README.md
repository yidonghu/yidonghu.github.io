# yidonghu 个人博客

夜色玻璃拟态的个人站点，Astro 5 静态构建，托管在 GitHub Pages。含独立「资源分享」分区、明暗双主题、任意路径的自定义页面、本地零依赖管理后台与 Windows 一键启动脚本。

| 项                            | 地址                                           |
| ----------------------------- | ---------------------------------------------- |
| 线上站点                      | https://yidonghu.github.io                     |
| 仓库                          | https://github.com/yidonghu/yidonghu.github.io |
| 本地预览（`npm run dev`）   | http://localhost:4321                          |
| 本地后台（`npm run admin`） | http://127.0.0.1:7788                          |

推送 `main` 后由 GitHub Actions 自动构建部署，约 1 分钟生效。

---

## 一键启动（Windows）

双击仓库根目录的两个 bat 即可，不用开终端：

| 文件                 | 作用                                                                       |
| -------------------- | -------------------------------------------------------------------------- |
| `启动管理后台.bat` | 启动后台并自动打开 `http://127.0.0.1:<adminPort>`                        |
| `启动本地预览.bat` | 启动本地预览（`astro dev`）并自动打开 `http://127.0.0.1:<previewPort>` |

两个脚本的端口都从 `app.config.json` 读，改配置即可，不用动 bat 本身。

脚本会自己处理这几种情况：

- **找 Node**：先用 PATH 里的 `node`，没有则回退 `C:\Program Files\nodejs\node.exe`；都没有会提示去 nodejs.org 装
- **首次运行**：`node_modules` 不存在时自动 `npm install`
- **重复启动**：检测到服务已在响应，只打开浏览器，不报端口占用
- **开浏览器时机**：轮询到服务真正返回 200 才打开，不会开出「连接被拒绝」的空页

服务跑在当前窗口里，**关掉窗口即停止服务**，不残留后台进程。

## 目录结构

```
blog_v2.0/
├─ app.config.json          # 本地端口、git 身份等「可填写配置」
├─ src/
│  ├─ config/
│  │  ├─ site.json          # 站点信息 + 布局开关（改布局只改这里）
│  │  └─ site.ts            # 读配置、导出 site/layout、注入 CSS 变量
│  ├─ data/
│  │  ├─ posts/*.md         # 文章
│  │  ├─ resources/*.md     # 资源分享
│  │  ├─ pages/*.md         # 自定义页面：文件名就是网址 /文件名/
│  │  └─ games/*.md         # 游戏区条目（含可玩小游戏的说明与介绍）
│  ├─ layouts/BaseLayout.astro
│  ├─ components/           # PostCard / ResourceCard / TagPill
│  ├─ pages/                # 首页、文章、标签、归档、资源、关于、RSS、404
│  │  ├─ [slug].astro       # 根路径自定义页面路由
│  │  └─ game/              # 游戏区：index 列表、[slug] 详情、play 可玩游戏本体
│  ├─ lib/content.ts        # 读取 Markdown、排序、标题、阅读时长、标签统计
│  ├─ lib/games.ts          # 读取 games/*.md（按 order 排序）
│  └─ styles/global.css     # 全站样式（含明暗两套变量）
├─ admin/
│  ├─ server.mjs            # 本地后台服务（零依赖，仅监听 127.0.0.1）
│  └─ ui/index.html         # 后台界面（单文件）
├─ scripts/
│  ├─ check.mjs             # 内容体检（构建前跑，提前发现字段缺失）
│  └─ port.mjs              # 给 bat 读端口用
├─ docs/
│  └─ 搭建方案.md            # 最初的技术方案与实施记录
├─ public/favicon.svg
├─ 启动管理后台.bat
├─ 启动本地预览.bat
└─ .github/workflows/deploy.yml
```

## 可填写的配置

两处，职责不重叠：

| 文件                     | 管什么                                                 | 谁在读它                                                       |
| ------------------------ | ------------------------------------------------------ | -------------------------------------------------------------- |
| `app.config.json`      | 本地调试：预览端口、后台端口、等待秒数、git 身份与远端 | 两个 bat、`admin/server.mjs`、`scripts/port.mjs`           |
| `src/config/site.json` | 站点内容与外观：站名、简介、导航、布局、主题色         | 构建时由 `src/config/site.ts` 读取，后台「站点设置」也会写回 |

```json
{
  "local": {
    "previewPort": 4321,
    "adminPort": 7788,
    "waitSeconds": 40
  },
  "git": {
    "userName": "yidonghu",
    "userEmail": "yidonghu1001@163.com",
    "remote": "https://github.com/yidonghu/yidonghu.github.io.git"
  }
}
```

- 端口改成别的值后，重新双击 bat 生效；`ADMIN_PORT` 环境变量的优先级高于这里
- 文件缺失或写坏不会让服务起不来：端口回退 4321 / 7788，git 项走仓库自身的 `git config`
- `site.json` 里的字段说明见下文「调整布局」

## 常用命令

| 命令                                      | 作用                                     |
| ----------------------------------------- | ---------------------------------------- |
| `npm install`                           | 装依赖（仅首次）                         |
| `npm run dev`                           | 本地开发预览，热更新，端口 4321          |
| `npm run build`                         | 生成静态文件到 `dist/`                 |
| `npm run preview`                       | 预览 `dist/` 构建产物                  |
| `npm run admin`                         | 启动本地管理后台                         |
| `npm run check`                         | 内容体检：字段缺失、链接非法、占位符残留 |
| `npm run port:admin` / `port:preview` | 打印 bat 实际会用的端口                  |

## 出问题怎么查

按这个顺序排查，基本能定位到具体一层：

| 现象                        | 先跑                                            | 看什么                                                 |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------ |
| 构建报错、页面缺内容        | `npm run check`                               | 哪个文件缺字段、链接是不是占位符                       |
| 改了数据但页面没变          | `npm run build` 后看 `dist/` 是否有对应目录 | 是没构建，还是浏览器缓存（`Ctrl+Shift+R`）           |
| 后台保存失败                | 浏览器 F12 → Network 看 `/api/post` 等响应   | 409 通常是同名文件已存在                               |
| 端口被占用 / bat 打不开页面 | `npm run port:admin`                          | 实际端口；再用 `netstat -ano \| findstr :端口` 找进程 |
| 线上没更新                  | Actions 页面                                    | 最新一次工作流是否绿色，失败点在哪一步                 |

`app.config.json` 支持把端口换成空闲值，免去杀进程：改完重新双击 bat 即可。

## 发一篇文章

在 `src/data/posts/` 新建 `xxx.md`，文件名即访问地址 `/posts/xxx/`（建议小写字母、数字、连字符）：

```yaml
---
title: "标题"
description: "一句话摘要，用于列表页与 SEO"
pubDate: 2026-11-14
tags: ["Astro", "随笔"]
category: "随笔"
draft: false
pinned: false
---
```

- `draft: true` 不参与构建
- `pinned: true` 排在最前
- 阅读时长按中文 400 字/分钟、英文 200 词/分钟自动估算
- 正文里的 `##` / `###` 标题会自动生成右侧目录

## 加一个自定义页面（`/任意名字/`）

除了文章和资源，站点支持**任意根路径页面**，地址就是文件名：`src/data/pages/links.md` → `https://yidonghu.github.io/links/`。

在 `src/data/pages/` 新建 `xxx.md`：

```yaml
---
title: "页面标题"          # 必填
description: "一句话简介"   # 显示在标题下方，也进 SEO
nav: true                  # 是否加入顶栏导航
navLabel: "./链接"          # 顶栏上的文字，留空用 title
order: 10                  # 排序，数字小的靠前
updated: 2026-11-29
draft: false               # true 则不生成页面
---
```

正文就是普通 Markdown，`##` / `###` 照常排版。

- 文件名只能用字母、数字、`-`、`_`，因为它直接当网址用
- `posts` / `resources` / `tags` / `archive` / `about` / `rss` / `404` / `index` 是站点已有路径，不能拿来做页面名，`npm run check` 会报错拦住
- 页面之间、页面和文章之间可以互相链接，写 `/名字/` 即可
- 不想留示例页就删掉 `src/data/pages/links.md`，顶栏的「链接」入口会自动消失

## 游戏区（`/game/`）

一个自带小游戏的独立分区，是「不用后台也能加一个不一样页面」的样例。

| 路径 | 作用 |
| --- | --- |
| `/game/` | 列表页，卡片式，读 `src/data/games/*.md` |
| `/game/<slug>/` | 条目详情（Markdown 正文 + 「开始玩」按钮） |
| `/game/play/` | 可玩的小游戏本体（原生 JS + Canvas，无第三方依赖） |

加一个条目：在 `src/data/games/` 新建 `xxx.md`，`playable` 填游戏地址就会显示「开始玩」：

```yaml
---
title: "游戏名"
summary: "一句话简介"
order: 1                     # 小的在前
updated: 2026-12-11
playable: "/game/play/"      # 不填就是纯图文条目
tags: ["小游戏"]
---
```

游戏本体写在 `src/pages/game/play.astro`：`<canvas>` + 一段 `<script>`，状态机 `ready / playing / over`，键盘方向键与指针都能控制，最高分存 `localStorage`（键名 `game:nailong:best`）。想换游戏就替换那个文件，列表和详情页不用动。

最快的做法是后台「页面」页签 →「+ 新页面」→ 填标题和路径 → 保存 → 去「发布」推送，等 Actions 跑完即可访问。

在 `src/data/resources/` 新建 `xxx.md`：

```yaml
---
title: "资源名称"
platform: "baidu"                 # baidu / quark / aliyun / lanzou / github
url: "https://pan.baidu.com/s/xxxx"
code: "8x2k"                      # 提取码，没有就留空
repo: "https://github.com/xxx/yyy" # 可选：源码仓库，填了才显示「GitHub 仓库」按钮
size: "4.7 MB"
updated: 2026-11-12
status: "ok"                      # ok 有效 / pending 待补 / dead 已失效
tags: ["模板", "源码"]
summary: "一句话说明"
---
```

字段说明：

| 字段               | 作用                                                 |
| ------------------ | ---------------------------------------------------- |
| `platform`       | 决定卡片徽章颜色与资源页筛选分组                     |
| `url` / `code` | 分别对应「复制链接」「复制提取码」两个按钮，二者独立 |
| `repo`           | 额外的「GitHub 仓库」入口，与网盘链接互不影响        |
| `status: dead`   | 卡片变灰并标注「已失效」，仍保留，方便回头补链接     |

资源页支持按平台筛选、只看有效、按更新时间排序；每张卡上的「报告失效」会打开预填标题与正文的 GitHub Issue（零后端）。

## 调整布局

改 `src/config/site.json`，重新构建即生效：

| 字段                                 | 取值                            | 作用                                                                  |
| ------------------------------------ | ------------------------------- | --------------------------------------------------------------------- |
| `nav`                              | 数组                            | 顶栏导航文字与链接（自定义页面勾了「加入导航」会自动追加在后面）      |
| `listStyle`                        | `rows` / `cards`            | 文章列表是命令行行式还是卡片式                                        |
| `tocPosition`                      | `right` / `hidden`          | 文章目录位置（窄屏自动移到正文上方）                                  |
| `width`                            | 如 `76rem`                    | 全站内容宽度                                                          |
| `defaultTheme`                     | `dark` / `light`            | 新访客的默认明暗（之后跟随访客手动切换）                              |
| `accent` / `accentAlt`           | 色值                            | 暗色主题主色、辅助色（当前为香槟金 `#e4b863` + 月光蓝 `#7c9cc4`） |
| `accentLight` / `accentAltLight` | 色值                            | 亮色主题对应的两个色                                                  |
| `homeModules`                      | `intro,latest,resources,tags` | 首页模块顺序，可增删                                                  |
| `excerptLines`                     | 数字                            | 卡片摘要行数                                                          |
| `showGrid`                         | `true` / `false`            | 背景网格（关掉后背景光仍在，玻璃才有东西可透）                        |

## 主题

暗色与亮色都是同一套玻璃拟态：暗色是深蓝夜底 `#0b1322` + 三团背景光，亮色是米白底 + 磨砂白玻璃（`rgba(255,255,255,.6)`），面板统一 `backdrop-filter` 虚化背景，靠背后的光显出轮廓。香槟金只用在按钮、当前导航和关键数字，正文链接用月光蓝。

- 两套变量都在 `src/styles/global.css` 顶部，切换按钮在顶栏右侧，状态存 `localStorage`，首屏内联脚本防闪
- 亮色实测对比度：正文 11.33:1、摘要 6.22:1、小字 4.78:1、链接 6.34:1（WCAG AA 全部达标）
- 列表行悬停有独立效果：左侧竖条长出 + 一道柔光斜扫 + 玻璃底浮起，`prefers-reduced-motion` 下不位移
- 平台徽章在亮色下单独一套深色值（6.6～8.6:1），避免浅色徽章在浅底上看不清
- 代码块用 Shiki（`github-dark-dimmed`），样式由构建时内联
- 样式由 `build.inlineStylesheets: 'always'` **内联进每个页面**，不再依赖 `/_astro/*.css`：每次部署旧哈希文件会被删除，缓存里的旧 HTML 指向它就会变成整页无样式的裸页，内联后这条路彻底断掉

## 管理后台

```bash
npm run admin
```

打开 http://127.0.0.1:7788（端口可用 `ADMIN_PORT` 改），五个页签：

| 页签     | 能力                                                                           |
| -------- | ------------------------------------------------------------------------------ |
| 文章     | 新建 / 编辑 / 删除，Markdown 编辑 + 实时预览，草稿、置顶开关                   |
| 页面     | 新建 `/任意名字/` 页面，填路径、简介、排序、是否进顶栏，带模板正文与实时预览 |
| 资源     | 网盘类型、链接、提取码、GitHub 仓库、状态、标签、简介的增删改                  |
| 站点设置 | 站名、简介、社交链接、列表样式、主题色、首页模块等，直接写回 `site.json`     |
| 发布     | 查看改动清单（git status）→ 一键 `add + commit + push`                      |

接口一览（服务端零依赖，只监听回环地址）：

| 方法   | 路径                    | 作用                                                   |
| ------ | ----------------------- | ------------------------------------------------------ |
| GET    | `/api/state`          | 文章 + 页面 + 资源 + 站点配置 + git 状态               |
| POST   | `/api/post`           | 写入文章（`create: true` 时拒绝覆盖同名文件）        |
| DELETE | `/api/post?slug=`     | 删除文章                                               |
| POST   | `/api/page`           | 写入自定义页面，返回访问路径；与站点已有路径重名会 400 |
| DELETE | `/api/page?slug=`     | 删除页面（顶栏入口同步消失）                           |
| POST   | `/api/resource`       | 写入资源                                               |
| DELETE | `/api/resource?slug=` | 删除资源                                               |
| POST   | `/api/site`           | 写回 `site.json`                                     |
| POST   | `/api/publish`        | `git add -A` → commit → push                       |

所有删除都是文件删除，可被 git 回滚；没有远端时 `/api/publish` 会返回明确提示而不是静默失败。

## 部署到 GitHub Pages

1. 仓库名必须是 `<用户名>.github.io`，站点根地址才是 `https://<用户名>.github.io`
2. 关联远端并推送：

```bash
git remote add origin https://github.com/<用户名>/<用户名>.github.io.git
git push -u origin main
```

3. 仓库 `Settings → Pages → Build and deployment`，Source 选 **GitHub Actions**（选 `Deploy from a branch` 会把 Astro 源码当 Jekyll 编译，结果必然白屏）
4. 推送后 Actions 自动构建，约 1 分钟可访问

流水线在 `.github/workflows/deploy.yml`：`actions/checkout@v4` → `withastro/action@v3`（Node 22）→ `actions/deploy-pages@v4`，权限需要 `contents: read`、`pages: write`、`id-token: write` 三项，缺一不可。

本仓库单独设置了提交身份，不影响全局配置：

```
user.name  = yidonghu
user.email = yidonghu1001@163.com
```

## 常见问题

**推送后线上还是旧内容**

浏览器缓存。`Ctrl + Shift + R` 强刷；Actions 里确认最新一次工作流是绿色。

**首页白屏、样式全丢**

先 `Ctrl + Shift + R` 强刷一次。如果整页是没样式的一堆链接，说明浏览器缓存的是旧 HTML、引用的 `/_astro/xxx.css` 已被新部署删除——现在样式已内联进 HTML，不会再出现；仍遇到就清一次站点缓存。另外 `Settings → Pages` 的 Source 必须是 **GitHub Actions**（选 `Deploy from a branch` 会把 Astro 源码当 Jekyll 编译，结果必然白屏）。

**构建出来的页数突然变少**

`src/data/posts`、`src/data/resources` 里有文件被删，或文章被标了 `draft: true`。用 `git status` 看有没有 `D` 记录，`git checkout -- src/data` 可恢复。

**bat 双击闪退 / 中文乱码**

两个 bat 都是 UTF-8 无 BOM + CRLF。用记事本改过并另存成「UTF-8 带 BOM」会让首行 `@echo off` 失效，需要改回无 BOM。

**后台提示「已存在 xxx.md」**

同名文件已存在，换一个 slug，或先在文章页签删掉旧的。

**资源页的筛选没反应**

筛选是纯前端脚本，检查浏览器控制台是否有报错；平台值必须是 `baidu / quark / aliyun / lanzou / github` 之一。

**新建的 `/名字/` 页面访问是 404**

三种常见原因：路径用了中文或空格（只允许字母、数字、`-`、`_`）；文件名撞上了站点已有路径（`posts`、`resources` 等）；只保存没推送——页面是构建时生成的，必须等 Actions 跑完。

## 尚未实现

- 评论：计划接 giscus（基于 GitHub Discussions，静态站零后端）
- B站最新投稿：手动维护卡片，或 Actions 定时抓取（接口有 wbi 签名与风控，失败需静默降级）
- 站内搜索目前是前端过滤标题/标签/摘要，文章量上百后可换 Pagefind 建索引

## 许可

站点代码基于 Astro 构建，可自由参考；文章与资源条目内容版权归作者所有，转载请注明出处。

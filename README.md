# BT-SEC 网络安全知识库

静态网络安全知识库：27 篇实战笔记（含等保合规专区）、5 大类、144 条网络协议（每条含原理与应用、安全要点详解）、50 条常用命令、40 条术语、16 个工具。纯 HTML/CSS/JavaScript，无数据库、无构建步骤、无追踪脚本。

本地目录：`C:\Users\wolf\Desktop\BT-SEC-KB` · 线上地址：`https://1010cat.github.io/bt-sec-kb/`

## 本地预览

Windows（双击 `start-server.bat`，或在文件夹中执行）：

```bat
cd /d "C:\Users\wolf\Desktop\BT-SEC-KB"
py -m http.server 8080
```

然后打开 `http://localhost:8080/`。如果 `py` 不可用，改用 `python -m http.server 8080`。

macOS / Linux：

```bash
cd "/Users/你/Desktop/BT-SEC-KB"
python3 -m http.server 8080
```

也可直接双击 `index.html` 打开（建议用本地 HTTP 服务器，复制代码/部分浏览器功能更稳定）。停止服务在终端按 `Ctrl+C`。

## 功能

- 知识库（27 篇，5 分类：等保合规/安全基础/渗透测试/漏洞与防御/运维与应急）、分类筛选、上下篇导航。
- **等保合规专区**：概述与定级、GB/T 22239-2019 标准框架、工作流程、测评方法与四值判定、常见不符合项整改、证据与文档管理。
- 全局搜索：一次检索文章、术语、工具、命令、协议五类内容，命中关键词高亮。
- **协议大全**：144 条协议按层分组，每行可点击展开「原理与应用 + 安全要点」详解；页内按协议名/端口/用途搜索。
- **命令速查**页：10 组 58 条排查/加固/运维命令（含「等保核查」组），按组筛选，一键复制。
- **工具速查**页：16 个工具，每个带常用命令示例（可复制）、使用前提与注意事项，按类型筛选。
- 文章目录（自动）、代码复制、阅读进度条、回到顶部、移动端抽屉导航、首页数字滚动与卡片动效、打印样式。

## 项目结构

```
BT-SEC-KB/
├── index.html              页面骨架：侧边栏、顶栏、搜索、view 容器
├── assets/
│   ├── styles.css          科技感暗色主题、响应式、文章/命令/打印样式
│   ├── app.js              路由、搜索、渲染、目录、代码复制、进度条、背景动画
│   ├── data.js             分类、工具（含 cmds）、术语、命令库（window 导出）
│   ├── articles.js         27 篇文章正文（window 导出）
│   ├── protocols.js        144 条协议（含 explain/security 详解）
│   └── favicon.svg
├── README.md
└── start-server.bat
```

## 内容编辑

- **文章**：`assets/articles.js` 的 `KB_ARTICLES_A` 数组。每篇包含 `id`（唯一，用于 URL）、`title`、`cat`（必须存在于分类）、`summary`、`tags`、`updated`（`YYYY-MM-DD`）、`read`（分钟）、`body`（HTML）。
  - `body` 里的 `<h2>` / `<h3>` 会自动生成文章目录。
  - `<pre class="code"><code>...</code></pre>` 会自动出现“复制”按钮；代码里的 `<` `>` `&` 请按 HTML 实体转义。
  - `.callout.info/.warn/.tip`、`.table-wrap`、`ul.checklist` 按现有示例使用。
  - 数组末尾保留 `window.KB_ARTICLES_A = KB_ARTICLES_A;`，不要删除。
- **分类/工具/术语/命令**：`assets/data.js` 的 `KB_CATEGORIES` / `KB_TOOLS` / `KB_GLOSSARY` / `KB_COMMANDS`。
  - 工具：`cmds` 数组（`{cmd, desc}`）会渲染成可复制的命令块。
  - 命令库：`KB_COMMANDS` 按 `{group, items: [{cmd, desc, note}]}` 组织，命令速查页与全局搜索自动读取。
  - 末尾已导出到 `window`，不要删除。
- **协议**：`assets/protocols.js` 的 `KB_PROTOCOLS`。每条 `{name, port, transport, layer, tag, desc, explain, security}`；`explain`（原理与应用）与 `security`（安全要点）渲染为可展开详解。
- **样式**：`assets/styles.css` 使用 CSS 变量；主色/强调色在 `:root` 与分类 `color` 中调整。
- 修改后直接刷新，无需构建/编译。

## 发布到 GitHub Pages（现行方式）

站点托管在 GitHub Pages（账号 `1010cat`，仓库 `bt-sec-kb`，分支 `main`）。从这台机器直连 GitHub 的 git 协议会被重置，**发布走 REST API**（`api.github.com` 可达）：

1. 修改本地文件并本地验证（`node --check assets/*.js` + 本地 HTTP 预览）。
2. 用 `git credential fill` 从凭据管理器取 token（不落日志），对每个变更文件：`GET /repos/1010cat/bt-sec-kb/contents/<path>` 取 `sha`，再 `PUT` 相同路径 `{message, content(base64), sha, branch:"main"}`。
3. GitHub Pages 自动重建，`curl -sI https://1010cat.github.io/bt-sec-kb/` 确认 200（CDN 缓存约 10 分钟，验证用带时间戳的查询串）。
4. 备份同步到 Gitee 仓库 `XZZXWH_0/bt-sec-kb1`（`git push gitee main:master`，凭据已缓存）。

路由使用 hash（如 `#/kb/db-basics`），**不需要伪静态/服务器重写规则**。

## 公网访问方案（已落地）

- **现行**：GitHub Pages，`https://1010cat.github.io/bt-sec-kb/`，免费、长期在线、不依赖本机。
- **备选**：腾讯 EdgeOne Pages（国内访问更快，需腾讯云账号，未备案只能走海外节点）；Cloudflare Tunnel（临时预览，电脑需开机）。
- Gitee Pages 已于 2024 年 5 月下线，不可用；Gitee 仓库仅作代码备份。

## 安全与使用边界

- 仅用于**授权环境、合法学习与运维参考**。未经授权扫描/访问/修改系统可能违法；工具不等于授权。
- 等保内容为通用知识整理，测评、定级与整改请以 GB/T 22239-2019 / GB/T 28448-2019 原文与属地公安机关要求为准。
- 站点是静态页面，不包含后端/数据库/凭据；不要把密钥、客户数据或未经授权的目标信息写进文章/源文件。

## 已做验证

- 本地 HTTP 服务下加载通过：27 篇文章、5 分类、144 条协议（全部含 explain/security 详解）、10 组 58 条命令、16 工具、40 术语；文章 id 无重复、分类归属正确。
- 知识库筛选、五类全局搜索与关键词高亮、清除搜索、命令/工具分组筛选、代码复制、文章目录、协议行展开/收起与页内搜索、上下篇、阅读进度条、回到顶部、首页数字滚动动效可用。
- 桌面 1440px、移动 390px 检查无水平滚动；侧边栏在移动端以抽屉/遮罩呈现，路由切换自动收起。
- 说明：视觉截图/无障碍完整审计未在此环境做人工终审；发布前建议用目标浏览器/网络再抽查。

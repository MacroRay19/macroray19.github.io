# Macro Ray Blog

Astro 个人博客：默认深色、全屏留白首屏、全局缓慢星点与索引式内容区，记录软件开发、技术实践、随笔和生活观察。设计语言见 [docs/DESIGN.md](docs/DESIGN.md)。

## 技术栈

- Astro：默认零 JavaScript，交互按需注水
- Markdown + MDX：文章与交互组件共存
- Content Collections：frontmatter 类型校验（schema 见 `src/content/config.ts`）
- Tailwind CSS 4 + Typography：文章排版基础
- Shiki：代码高亮
- Pagefind / giscus / Umami：搜索、评论、统计（预留集成）
- 部署：GitHub Pages（`.github/workflows/deploy.yml`，push 到 main 自动发布）

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 本地开发（http://localhost:4321）
npm run build        # astro check + 静态构建，产物在 dist/
npm run preview      # 预览构建产物
npm run format       # Prettier 格式化
npm run format:check # CI 同款只读检查
```

## 目录结构

```
src/
  content/writing/   # 文章集合（Markdown，frontmatter 走 schema 校验）
  layouts/           # BaseLayout：导航、星点背景、动效
  pages/             # 路由（index、writing/[slug]）
  plugins/           # remark-wikilinks：双链渲染
  styles/            # Tailwind 4 CSS-first 入口与全局样式
scripts/
  import-writing.mjs # 从 Obsidian 库导入文章（一次性工具）
docs/
  DESIGN.md          # 设计语言与禁忌清单
```

## 内容工作流

文章在 Obsidian 中写作，确认可以公开后用导入脚本同步进集合：

```bash
OBSIDIAN_VAULT=<vault 文件夹路径> node scripts/import-writing.mjs
```

导入规则：Note 属性（created/updated/tags）映射为 frontmatter；正文 wikilink 原样保留，由 `remark-wikilinks` 在渲染期解析。**导入前必须确认公开范围，清理内部链接与附件路径。**

## 仓库约定

- `.gitignore` 排除了仅限本地的材料：第三方网站参考截图（`*-reference.png`）、内部活动记录（`docs/PROJECT_ACTIVITY.md`）、本地 QA 截图（`.qa-screens/`）。这些文件只留在本机。
- 动效一律尊重 `prefers-reduced-motion`；编码与注释默认 ASCII，注释只解释非显然决策（详见 [AGENTS.md](AGENTS.md)）。
- 推送到 `main` 会触发 GitHub Actions 执行完整构建校验。

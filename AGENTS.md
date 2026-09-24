# 项目通用编码要求

- 使用 Astro 页面与 Content Collections；交互只在必要时使用客户端脚本或岛组件。
- 优先静态生成、语义化 HTML、键盘可用交互和可访问颜色对比度。
- 保持 Macro Ray 视觉基调：深色默认、低饱和灰绿色、充足留白、精确索引感；避免模板化卡片、无意义装饰和自动播放音乐。
- 文章使用 Markdown/MDX，frontmatter 必须符合 `src/content/config.ts` schema。
- 不得把内部项目、敏感信息或未确认公开的个人信息写入公开内容。
- 动效必须尊重 `prefers-reduced-motion`，不能影响阅读、滚动或移动端布局。
- 修改后运行 `npm run build`；页面修改检查桌面和手机宽度，确认没有溢出、遮挡和无效链接。
- 默认使用 ASCII 代码与注释；注释只解释非显然的决策。

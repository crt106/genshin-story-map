# CLAUDE.md

本文件给 Claude Code 或其他 AI 编程代理使用。它与 `AGENTS.md` 目标一致：让代理快速理解仓库边界、数据模型和验证方式。

## 仓库概览

`genshin-story-map` 是一个 Astro 静态内容站，用于整理《原神》剧情游玩/观看顺序。核心数据全部在 `content/`，前端页面和交互组件从 Astro Content Collections 读取 YAML/Markdown 生成。

主要技术：

- Astro 7 + React 19
- TypeScript strict
- Tailwind CSS 4
- Astro Content Collections + Zod
- `@xyflow/react` 版本画布
- `cytoscape` 关联网络
- Vitest + Testing Library

## 开发命令

```powershell
npm install
npm run dev
npm test
npm run check:refs
npm run build
```

命令说明：

- `npm run dev`：启动本地开发。
- `npm test`：运行全量测试。
- `npm run check:refs`：检查内容引用、任务前置环和业务规则。
- `npm run build`：执行 `check:refs` 后构建站点。
- `npm run extract`：读取 `AGD_PATH` 指向的 AnimeGameData，生成任务草稿。
- `npm run fetch-bili`：补全 B 站视频元数据和封面。
- `npm run fetch-avatars`：补全角色头像。

## 重要文件

- `package.json`：脚本和依赖。
- `astro.config.mjs`：Astro、React、Tailwind、Pagefind 集成。
- `src/content.config.ts`：内容 schema 和引用字段的权威来源。
- `scripts/check-refs.ts`：构建前引用完整性校验。
- `src/lib/ref-check.ts`：跨集合引用检查逻辑。
- `src/lib/graph-check.ts`：任务前置环检测。
- `src/lib/build-canvas-data.ts`：把 Content Collections 转为画布数据。
- `src/lib/canvas-layout.ts`：版本画布确定性布局。
- `src/components/VersionCanvas.tsx`：版本画布 React 岛屿。
- `docs/superpowers/specs/2026-07-07-genshin-story-map-design.md`：项目设计背景。

## 内容目录

- `content/versions/*.yaml`：版本。
- `content/quests/*.yaml`：任务。
- `content/characters/*.yaml`：角色。
- `content/foreshadows/*.yaml`：伏笔。
- `content/videos/*.yaml`：视频。
- `content/pages/*.md`：静态 Markdown 页。

内容 id 等于文件名去扩展名。例如 `content/versions/4.2.yaml` 的 id 是 `4.2`。不要在 YAML 中随意增加未被 schema 接受的字段。

## 引用规则

以 `src/content.config.ts` 为准：

- 任务的 `version` 指向版本 id。
- 任务的 `anchor`、`prerequisites` 指向任务 id。
- 任务的 `characters` 指向角色 id。
- 任务步骤里的 `video`、任务的 `fanworks`、版本的 `pv` 和 `characterDemos` 指向视频 id。
- 伏笔的 `plantedAt[].quest`、`revealedAt[].quest` 指向任务 id。
- 伏笔的 `characters` 指向角色 id。

额外业务规则：

- `type: archon` 的任务不能有 `anchor`。
- `prerequisites` 不能形成环。
- `series` 用于跨版本任务线。只有一个成员时通常需要确认拼写。
- 剧透内容使用结构化字段 `spoiler: true`。

## 内容建模原则

整理版本内容时，除引用规则外还遵循以下原则：

- **跨版本任务线必须拆分并连线。** 一条任务线（世界任务系列、传说、幕次等）若跨多个版本发布，就按版本拆成多个节点：每个节点 `version` 填各自版本、`anchor` 指向同版本已存在的任务节点（可以是 `archon` 或分支任务）、`series: <线路id>` 标同一线路、`prerequisites` 指向上一节点。`series` 相同的节点会自动按（版本发布日期, order）排成跨版本链，并在画布生成「← 接 / → 续于」幽灵连线节点（逻辑见 `src/lib/series-links.ts`）。只有整条线在单一版本内发布完毕才用单节点。范例：「森林书」四章全部 3.0 发布 → 单节点 `wq-aranyaka-1`；「龙选者的旅迹」跨 5.0/5.2/5.5 → 拆 `wq-dragon-chosen-1/2/3` 三节点 `series: dragon-chosen` 连线。
- **重要世界任务判定标准。** 所有会引导玩家探索地图、开区域、解锁独立地图机制或串起区域探索路线的世界任务，都属于重要世界任务，需要进入 `content/quests/` 并关联到对应版本画布；不要只收主线或角色任务。AGD 草稿里同一 `chapter` 下的多个小任务，通常应合并成一个站点导航节点，并在 `note` 里概括代表性小节。
- **版本归属取数方式（AGD 不编码版本号）。** 判定某系列各任务属于哪个版本：先 `npm run extract`（读 `AGD_PATH`，默认 `D:/ProgramSource2/AnimeGameData`）生成 `content/quests/_drafts/`，其中 `chapter`/`title`/`order` 是 AGD 权威（`version` 是 `FILLME`，需人工填）。用 `order` 聚簇判分批：order 连续=同批同版本，出现大跳跃的多个簇=跨版本分批。再用官方 wiki/攻略核实每簇的具体版本号——**不要只信历史调研报告**，它可能漏收或拆错（曾把「龙选者的旅迹」误当「旅途 I/II/III」、把整条大型世界任务线漏掉）。
- **魔神主线节点封面。** 画布 `archon` 节点靠 `cover` 显示 250px 剧情图，缺失则显示 ❖ 占位符。惯例复用该版本 PV 封面 `/covers/videos/v-<主>-<次>-pv.jpg`（1.x–3.x 做法；4.x 用专门截图 `/covers/quests/*.jpg`）。分支节点不显示 cover——`story` 传说任务显示角色侧脸头像（靠角色 `avatar` 字段），`world` 不显示图。
- **头像/视频抓取取数。** `fetch-avatars` 按角色 YAML 的 `name`（中文）匹配 AGD 解析侧脸图，`name` 必须与 AGD 官方中文名完全一致（如「瓦雷莎」非「瓦蕾莎」）否则抓不到；未实装 NPC（如卡皮塔诺）enka 无侧脸图，`avatar` 留空（前端无 fallback，指向不存在的图会破图）。`fetch-bili` 按 `bv` 抓标题+封面，抓完须核对标题与预期是否一致以排除假 BV。抓完头像（或手动补充头像 PNG 后）须跑 `python scripts/normalize-avatars.py` 裁剪透明边距并居中——原图内容偏左下，不归一化则圆形裁剪里脸会偏。

## 修改原则

- 优先保持内容数据驱动。新增版本、任务、角色、伏笔、视频时，应优先改 `content/`，不要硬编码到页面组件。
- 复杂逻辑放 `src/lib/`，页面和组件只做展示和轻量组装。
- 新增引用字段时，同步更新 `src/content.config.ts`、`src/lib/ref-check.ts` 和相关测试。
- 新增数据管线能力时，把可测试核心放到 `src/lib/*-core.ts`，CLI 文件只处理文件系统、网络和输出。
- 版本画布坐标由 `src/lib/canvas-layout.ts` 计算，不要在 YAML 里加手工坐标。
- UI 文案、注释和用户可见文本使用中文。

## 验证策略

按改动范围选择验证：

- 内容 YAML：至少跑 `npm run check:refs`。
- schema、引用校验、布局算法、数据转换：跑对应单测，再跑 `npm run check:refs`。
- Astro 页面、React 组件、CSS：跑 `npm test` 和 `npm run build`。
- B 站或头像抓取脚本：跑单测；真实网络失败可能是风控，说明现象即可。
- 搜索、构建、部署相关：跑 `npm run build`。

定向测试示例：

```powershell
npx vitest run tests/ref-check.test.ts
npx vitest run tests/canvas-layout.test.ts
npx vitest run tests/canvas-nodes.test.tsx
npx vitest run tests/fetch-bili.test.ts
```

## 不要提交的内容

以下内容已在 `.gitignore` 中排除，也不要手动纳入版本控制：

- `node_modules/`
- `dist/`
- `.astro/`
- `.env`
- `AnimeGameData/`
- `animegamedata*/`
- `content/quests/_drafts/`
- `*.stackdump`

AnimeGameData 原始数据只作为本地提取输入。视频资源只记录 BV 号和封面快照，站点跳转到 B 站原页面。

## Git 工作流

动手前查看：

```powershell
git status --short
```

不要回滚用户已有改动。保持改动聚焦。需要提交时使用 conventional commits：

- `feat: ...`
- `fix: ...`
- `docs: ...`
- `chore: ...`

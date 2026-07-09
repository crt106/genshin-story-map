# AGENTS.md

本文件给 AI 编程代理使用。对这个仓库动手前，先读完本文件，再按实际任务补充阅读相关源码、测试和内容文件。

## 项目定位

这是一个《原神》剧情游玩顺序导航静态站，目标是按版本组织任务、角色、伏笔和视频资源，提供剧情总览、版本画布、人物页、关联网络、PV 库、二创精选和指南页。

技术栈：

- Astro 7 静态站，React 19 岛屿组件
- TypeScript，Astro Content Collections + Zod 做内容 schema
- Tailwind CSS 4，经 `@tailwindcss/vite` 接入
- `@xyflow/react` 用于版本画布，`cytoscape` 用于关联网络
- Vitest + Testing Library 做单元/组件测试
- 内容源为 `content/` 下的 YAML/Markdown

## 常用命令

在 Windows PowerShell 中执行：

```powershell
npm install
npm run dev
npm test
npm run check:refs
npm run build
```

脚本入口：

- `npm run dev`：本地开发服务器。
- `npm test`：运行 Vitest。
- `npm run check:refs`：解析 `content/`，检查引用完整性、前置任务环、业务规则。
- `npm run build`：先跑 `check:refs`，再执行 Astro 构建。
- `npm run extract`：从本地 AnimeGameData 生成任务草稿，需要设置 `AGD_PATH`。
- `npm run fetch-bili`：根据 `content/videos/*.yaml` 的 BV 号补全标题和本地封面。
- `npm run fetch-avatars`：补全角色头像资源。

## 目录结构

- `src/pages/`：Astro 页面路由。
- `src/layouts/`：页面布局，主要是 `BaseLayout.astro`。
- `src/components/`：Astro/React 组件，版本画布、详情面板、视频卡等都在这里。
- `src/lib/`：纯逻辑模块，优先在这里实现可测试的数据转换、布局和校验逻辑。
- `src/content.config.ts`：Content Collections schema，是内容字段和引用规则的权威定义。
- `content/versions/`：版本 YAML，文件名去扩展名就是内容 id，例如 `4.2.yaml` 的 id 是 `4.2`。
- `content/quests/`：任务 YAML。
- `content/characters/`：角色 YAML。
- `content/foreshadows/`：伏笔 YAML。
- `content/videos/`：视频 YAML。
- `content/pages/`：Markdown 静态页内容。
- `public/`：静态资源，如封面和头像。
- `scripts/`：本地数据管线和校验脚本。
- `tests/`：Vitest 测试和 fixtures。
- `docs/superpowers/`：历史设计文档、实施计划和规格说明，可作为需求背景参考。

## 内容数据规则

内容 id 默认等于文件名去掉扩展名。不要在 YAML 中另写 `id` 字段，除非 schema 明确要求。

新增或修改 YAML 时必须对照 `src/content.config.ts`：

- `quests.version` 引用 `content/versions/` 的 id。
- `quests.characters` 引用 `content/characters/` 的 id。
- `quests.prerequisites`、`quests.anchor` 引用 `content/quests/` 的 id。
- `quests.steps[].video`、`quests.fanworks`、`versions.pv`、`versions.characterDemos` 引用 `content/videos/` 的 id。
- `foreshadows.plantedAt[].quest`、`foreshadows.revealedAt[].quest` 引用任务 id。
- `foreshadows.characters` 引用角色 id。

业务约束：

- `archon` 类型任务不能设置 `anchor`。
- `prerequisites` 不能形成环。
- `series` 表示跨版本任务线；只出现一次通常是拼写错误，`check:refs` 会给警告。
- 草稿任务写到 `content/quests/_drafts/`，该目录不参与构建也不入库。
- 剧透字段使用 `spoiler: true`，不要用文案约定替代结构化字段。

## 内容建模原则

整理版本内容时，除引用规则外遵循以下原则：

- **跨版本任务线必须拆分并连线。** 一条任务线（世界任务系列、传说、幕次等）跨多个版本发布时，按版本拆成多个节点：每个节点 `version` 填各自版本、`anchor` 指向同版本已存在的任务节点（`archon` 或分支任务均可）、`series: <线路id>` 标同一线路、`prerequisites` 指向上一节点。相同 `series` 的节点会按（版本发布日期, order）自动排成跨版本链并在画布生成「← 接 / → 续于」幽灵连线节点（逻辑见 `src/lib/series-links.ts`）。整条线只在单一版本内发布完毕才用单节点。范例：「森林书」四章全 3.0 → 单节点 `wq-aranyaka-1`；「龙选者的旅迹」跨 5.0/5.2/5.5 → `wq-dragon-chosen-1/2/3` 三节点 `series: dragon-chosen` 连线。
- **重要世界任务判定标准。** 所有会引导玩家探索地图、开区域、解锁独立地图机制或串起区域探索路线的世界任务，都属于重要世界任务，需要进入 `content/quests/` 并关联到对应版本画布；不要只收主线或角色任务。AGD 草稿里同一 `chapter` 下的多个小任务，通常应合并成一个站点导航节点，并在 `note` 里概括代表性小节。
- **版本归属取数方式（AGD 不编码版本号）。** 先 `npm run extract`（读 `AGD_PATH`，默认 `D:/ProgramSource2/AnimeGameData`）生成 `content/quests/_drafts/`，其中 `chapter`/`title`/`order` 为 AGD 权威，`version` 是 `FILLME` 需人工填。用 `order` 聚簇判分批：连续=同批同版本，多个有大跳跃的簇=跨版本分批。再用官方 wiki/攻略核实每簇具体版本号——不要只信历史调研报告，它可能漏收或拆错（如把「龙选者的旅迹」误拆为「旅途 I/II/III」）。
- **魔神主线节点封面。** 画布 `archon` 节点靠 `cover` 显示 250px 剧情图，缺失显示 ❖ 占位符；惯例复用版本 PV 封面 `/covers/videos/v-<主>-<次>-pv.jpg`（1.x–3.x 做法，4.x 用 `/covers/quests/*.jpg` 专门截图）。分支节点不显示 cover——`story` 显示角色侧脸头像（靠 `avatar` 字段），`world` 不显示图。
- **头像/视频抓取取数。** `fetch-avatars` 按角色 `name`（中文）匹配 AGD 解析侧脸图，`name` 须与 AGD 官方中文名完全一致（如「瓦雷莎」非「瓦蕾莎」）否则抓不到；未实装 NPC（如卡皮塔诺）enka 无图，`avatar` 留空（前端无 fallback，指向缺失图会破图）。`fetch-bili` 按 `bv` 抓标题+封面后须核对标题以排除假 BV。

## 代码组织习惯

- 能写成纯函数的逻辑放在 `src/lib/`，并补对应测试。
- Astro 页面负责取 Content Collections 数据和组装视图，不要把复杂排序、布局、引用遍历写散在页面里。
- 版本画布布局由 `src/lib/canvas-layout.ts` 维护，输入输出保持确定性，避免手写坐标散落在内容 YAML 中。
- 跨集合引用校验由 `src/lib/ref-check.ts` 和 `scripts/check-refs.ts` 维护；新增引用字段时同步更新校验和测试。
- CLI 脚本尽量把核心逻辑拆到 `src/lib/*-core.ts`，脚本只负责文件读写、网络和日志。
- UI 文案使用中文。

## 测试与验证

改动范围对应的最低验证：

- 只改文案或单个内容 YAML：运行 `npm run check:refs`。
- 改内容 schema、引用规则、数据转换或脚本：运行相关 `vitest` 文件和 `npm run check:refs`。
- 改页面、组件、布局或样式：运行 `npm test` 和 `npm run build`。
- 改 `scripts/fetch-bili.ts` 或 `scripts/fetch-avatars.ts`：优先跑单元测试；真实网络抓取可能受风控影响，失败时保留旧快照并说明。
- 改 Astro config、构建集成、搜索或部署相关逻辑：运行 `npm run build`。

常用定向测试示例：

```powershell
npx vitest run tests/ref-check.test.ts
npx vitest run tests/canvas-layout.test.ts
npx vitest run tests/fetch-bili.test.ts
```

## 资源与合规边界

不要提交：

- `node_modules/`
- `dist/`
- `.astro/`
- `.env`
- `AnimeGameData/` 或 `animegamedata*/`
- `content/quests/_drafts/`
- `*.stackdump`

AnimeGameData 原始文件只作为本地输入，不入库。视频只保存 BV 号、标题快照和封面快照，页面跳转到 B 站原页面，不内嵌播放。

## Git 注意事项

仓库可能处于脏工作区。开始修改前先看：

```powershell
git status --short
```

不要回滚用户已有改动。只编辑与当前任务相关的文件。若需要提交，使用 conventional commits，例如：

- `feat: 增加版本画布节点状态`
- `fix: 修复任务引用校验`
- `docs: 补充内容维护说明`
- `chore: 更新构建脚本`

# 传说任务侧脸头像 + 世界任务跨版本连线 设计文档

日期：2026-07-08
状态：已获用户批准（数据模型选 A：`series` 字段自动成链）

## 背景与目标

1. **传说任务卡片**标题条上显示对应角色的游戏侧脸半身像（UI_AvatarIcon_Side），如「[林尼侧脸] 被遗忘的怪盗」，复刻游戏「旅行历程」观感。
2. **世界任务长线**（如水仙十字系列）需要跨版本连接：4.0 的链尾有一条虚线连到 4.1 的后续任务，点击直接切到 4.1 版本页并聚焦该节点；反向亦然（链头显示「← 接 4.0 …」）。

## 功能一：传说任务侧脸头像

### 素材管线：`scripts/fetch-avatars.ts`

- 数据源：本地 AnimeGameData 克隆（`D:/ProgramSource2/AnimeGameData`，环境变量 `AGD_PATH` 覆盖），读 `ExcelBinOutput/AvatarExcelConfigData.json` 取 `nameTextMapHash` 与 `sideIconName`，用 `TextMap/TextMapCHS.json`（必要时合并 `TextMap_MediumCHS.json`）把哈希解析为中文名。
- 匹配：遍历 `content/characters/*.yaml`，按 `name` 字段精确匹配中文名 → 得到 `sideIconName`。
- 下载：`https://enka.network/ui/<sideIconName>.png` → `public/avatars/<角色id>.png`（透明底 PNG）。下载校验 HTTP 状态，失败不落盘（对齐 fetch-bili 的行为）。
- 回写：成功后往角色 YAML 写 `avatar: /avatars/<id>.png`。已有 avatar 且文件存在则跳过（幂等，可重复跑）。
- 匹配不到的角色（如戴因斯雷布等非实装角色）：打印警告并跳过，`avatar` 留空，UI 自动退化为无头像。
- 注册 npm script：`fetch-avatars`。

### UI：`BranchQuestNode`（src/components/canvas-nodes.tsx）

- 现状：已渲染 `data.avatar`（圆形 36px，`rounded-full` 裁剪）。改为侧脸样式：
  - 尺寸约 52px，透明底不裁圆；
  - 底部与标题条基线对齐、头部探出标题条上沿（负 margin-top / 绝对定位实现）；
  - 仅 `data.type === 'story'` 时渲染头像；world / event 不渲染（`build-canvas-data` 的 `avatar` 字段继续取 `characters[0].avatar`，由 UI 层按 type 过滤）。

## 功能二：跨版本任务线（数据模型 A）

### Schema（src/content.config.ts）

- quests 集合新增可选字段：`series: z.string().optional()`。
- 值为线路 id（kebab-case，如 `narzissenkreuz`）；同 id 即同一条长线。

### 链推导：`src/lib/series-links.ts`（新，纯函数）

```
buildSeriesLinks(all: Array<{id, series?, order, versionId, versionDate, title}>)
  → Map<questId, { prev?: SeriesNeighbor; next?: SeriesNeighbor }>
SeriesNeighbor = { questId, title, version }
```

- 同 series 按（版本 releaseDate 升序，order 升序）排序成链，相邻两项互为 prev/next。
- 纯函数、不依赖 astro:content，便于 vitest 单测。
- `build-canvas-data.ts` 调用它，把结果挂到 `CanvasQuestData.seriesPrev / seriesNext`（canvas-types.ts 同步扩展）。

### 布局：canvas-layout.ts

- 新节点类型 `seriesLink`（幽灵节点）：
  - 有 `seriesPrev` 的节点：其右侧偏上（x + 400, y − 30）放「← 接 {version}「{title}」」胶囊，虚线边从胶囊指向节点；
  - 有 `seriesNext` 的节点：其右侧偏下（x + 400, y + 56）放「→ 续于 {version}「{title}」」胶囊，虚线边从节点指向胶囊；
  - 幽灵节点不参与垂直干线堆叠，不影响既有 stack 布局。
- `CanvasNode.type` 联合类型扩为 `'archon' | 'branch' | 'seriesLink'`；幽灵节点 data 携带 `{ targetQuestId, targetVersion, label, direction }`。
- BranchFlowNode 增加隐藏的右侧 source/target Handle；幽灵节点带左侧 Handle。

### 节点组件与交互（canvas-nodes.tsx / VersionCanvas.tsx）

- `SeriesLinkNode`：虚线边框小胶囊（宽约 240px），箭头 + 文案，hover 发光（沿用 glow-hover）。
- 点击幽灵节点：`window.location.href = '/versions/{targetVersion}?focus={targetQuestId}'`（整页跳转，静态站无路由状态）。
- `VersionCanvas` 挂载时读取 `location.search` 的 `focus` 参数：
  - 找到目标节点 → `reactFlowInstance.setCenter`（或 fitView 到该节点）；
  - `setSelected(目标节点 data)` 直接打开任务详情面板；
  - 目标节点加一次性高亮样式（如 2s 的金色描边脉冲，CSS animation）。
- 虚线边样式：`strokeDasharray: '6 4'`，颜色沿用世界任务蓝（#7aa0d9）。

### 首批数据

给水仙十字三段打标 `series: narzissenkreuz`：

| 版本 | 任务 |
|------|------|
| 4.0 | wq-narzissenkreuz-1（藻海的寻踪） |
| 4.1 | wq-unfinished-comedy-1（未完成的喜剧） |
| 4.2 | wq-narzissenkreuz-2（水仙十字大冒险） |

### 校验：scripts/check-refs.ts

- 新规则：某 series 值全库只出现一次 → 警告（stderr 提示，不阻断构建；防打错字断链）。

## 测试

- `series-links` 单测：单成员（无 prev/next）、三成员跨版本排序、同版本内按 order 排序、无 series 字段不产出。
- `canvas-layout` 单测：幽灵节点坐标与虚线边生成；不影响既有干线堆叠断言。
- 现有 38 个测试保持全绿；`npm run build` 全量校验。

## 不做（YAGNI）

- 魔神任务主线不加跨版本节点；
- 活动（event）与世界任务卡不显示头像；
- QuestPanel 内部布局不动；
- 不做 series 的独立集合/落地页。

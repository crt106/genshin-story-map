# 传说任务侧脸头像 + 世界任务跨版本连线 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 传说任务卡标题条显示游戏侧脸头像；世界任务长线（series 字段）跨版本双向虚线跳转并自动聚焦。

**Architecture:** 纯函数 `buildSeriesLinks` 推导同 series 任务的跨版本前后邻居 → `buildCanvasData` 挂到节点数据 → 布局器生成 `seriesLink` 幽灵节点与虚线边 → 幽灵节点是 `<a href="/versions/{ver}?focus={id}">`，目标页 `VersionCanvas` 读 `?focus=` 居中+高亮+开面板。头像走 `fetch-avatars` 脚本（AGD 侧脸图标名 + enka CDN 下载），UI 仅对 `type: story` 渲染。

**Tech Stack:** Astro 7 + React 19 + @xyflow/react 12 + Tailwind v4 + vitest（jsdom + @testing-library/react）

## Global Constraints

- 全部注释/文案/commit message 用中文；Tailwind v4 不可用 `text-[--color-*]` 语法
- 路径别名 `@/` = `src/`；测试放 `tests/`，fixture 放 `tests/fixtures/agd/`
- AGD 本地克隆默认 `D:/ProgramSource2/AnimeGameData`，用 `AGD_PATH` 环境变量覆盖
- 下载类脚本：HTTP 非 2xx 一律不落盘（对齐 fetch-bili 行为）
- spec：`docs/superpowers/specs/2026-07-08-lq-avatar-series-link-design.md`

---

### Task 1: series 链推导纯函数

**Files:**
- Create: `src/lib/series-links.ts`
- Modify: `src/lib/canvas-types.ts`（新增 `SeriesNeighbor`，扩展 `CanvasQuestData`）
- Test: `tests/series-links.test.ts`

**Interfaces:**
- Produces: `buildSeriesLinks(quests: SeriesQuestInput[]): Map<string, SeriesLinkPair>`；
  `SeriesQuestInput = { id: string; series?: string; order: number; versionId: string; versionDate: number; title: string }`；
  `SeriesNeighbor = { questId: string; title: string; version: string }`（定义在 canvas-types.ts）；
  `SeriesLinkPair = { prev?: SeriesNeighbor; next?: SeriesNeighbor }`；
  `CanvasQuestData` 新增可选 `seriesPrev?: SeriesNeighbor; seriesNext?: SeriesNeighbor`

- [ ] **Step 1: 写失败测试**

```ts
// tests/series-links.test.ts
import { describe, it, expect } from 'vitest';
import { buildSeriesLinks, type SeriesQuestInput } from '@/lib/series-links';

const q = (id: string, series: string | undefined, versionId: string, versionDate: number, order = 100, title = id): SeriesQuestInput =>
  ({ id, series, order, versionId, versionDate, title });

describe('buildSeriesLinks', () => {
  it('无 series 字段的任务不产出条目', () => {
    expect(buildSeriesLinks([q('w1', undefined, '4.0', 1)]).size).toBe(0);
  });

  it('单成员 series：有条目但无 prev/next', () => {
    const m = buildSeriesLinks([q('w1', 's', '4.0', 1)]);
    expect(m.get('w1')).toEqual({ prev: undefined, next: undefined });
  });

  it('三成员跨版本按发布日期排序成链', () => {
    const m = buildSeriesLinks([
      q('w2', 'nz', '4.1', 20, 130, '未完成的喜剧'),
      q('w1', 'nz', '4.0', 10, 110, '藻海的寻踪'),
      q('w3', 'nz', '4.2', 30, 210, '水仙十字大冒险'),
    ]);
    expect(m.get('w1')).toEqual({ prev: undefined, next: { questId: 'w2', title: '未完成的喜剧', version: '4.1' } });
    expect(m.get('w2')).toEqual({
      prev: { questId: 'w1', title: '藻海的寻踪', version: '4.0' },
      next: { questId: 'w3', title: '水仙十字大冒险', version: '4.2' },
    });
    expect(m.get('w3')!.next).toBeUndefined();
  });

  it('同版本内按 order 排序', () => {
    const m = buildSeriesLinks([q('b', 's', '4.0', 1, 200), q('a', 's', '4.0', 1, 100)]);
    expect(m.get('a')!.next!.questId).toBe('b');
  });

  it('不同 series 互不影响', () => {
    const m = buildSeriesLinks([q('w1', 's1', '4.0', 1), q('w2', 's2', '4.1', 2)]);
    expect(m.get('w1')!.next).toBeUndefined();
    expect(m.get('w2')!.prev).toBeUndefined();
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/series-links.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

`src/lib/canvas-types.ts` 顶部加：

```ts
export interface SeriesNeighbor { questId: string; title: string; version: string }
```

并在 `CanvasQuestData` 中 `characters` 行之前加：

```ts
  seriesPrev?: SeriesNeighbor; seriesNext?: SeriesNeighbor;
```

新建 `src/lib/series-links.ts`：

```ts
// 同 series 任务按（版本发布日期，order）排序成链，推导跨版本前后邻居。
// 纯函数，不依赖 astro:content，由 build-canvas-data 与测试共同消费。
import type { SeriesNeighbor } from './canvas-types';

export interface SeriesQuestInput {
  id: string; series?: string; order: number;
  versionId: string; versionDate: number; title: string;
}
export interface SeriesLinkPair { prev?: SeriesNeighbor; next?: SeriesNeighbor }

export function buildSeriesLinks(quests: SeriesQuestInput[]): Map<string, SeriesLinkPair> {
  const bySeries = new Map<string, SeriesQuestInput[]>();
  for (const q of quests) {
    if (!q.series) continue;
    bySeries.set(q.series, [...(bySeries.get(q.series) ?? []), q]);
  }
  const out = new Map<string, SeriesLinkPair>();
  const toNeighbor = (x?: SeriesQuestInput): SeriesNeighbor | undefined =>
    x ? { questId: x.id, title: x.title, version: x.versionId } : undefined;
  for (const list of bySeries.values()) {
    list.sort((a, b) => a.versionDate - b.versionDate || a.order - b.order);
    list.forEach((q, i) => out.set(q.id, { prev: toNeighbor(list[i - 1]), next: toNeighbor(list[i + 1]) }));
  }
  return out;
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/series-links.test.ts`
Expected: PASS（5 个用例）

- [ ] **Step 5: Commit**

```bash
git add src/lib/series-links.ts src/lib/canvas-types.ts tests/series-links.test.ts
git commit -m "feat: series 跨版本链推导纯函数"
```

---

### Task 2: schema 与数据接线

**Files:**
- Modify: `src/content.config.ts`（quests schema 加 `series`）
- Modify: `src/lib/build-canvas-data.ts`（计算并挂 seriesPrev/seriesNext）

**Interfaces:**
- Consumes: Task 1 的 `buildSeriesLinks` / `SeriesQuestInput`
- Produces: `CanvasQuestData.seriesPrev / seriesNext` 在版本画布数据中可用

- [ ] **Step 1: schema 加字段**

`src/content.config.ts` quests schema 中 `anchor` 行后加：

```ts
    series: z.string().optional(), // 跨版本任务线 id（如 narzissenkreuz），同 id 自动成链
```

- [ ] **Step 2: build-canvas-data 接线**

`src/lib/build-canvas-data.ts`：

顶部 import 加：

```ts
import { buildSeriesLinks } from './series-links';
```

`const titleOf = ...` 之后加：

```ts
  const versions = await getCollection('versions');
  const dateOf = new Map(versions.map((v) => [v.id, v.data.releaseDate.valueOf()]));
  const seriesLinks = buildSeriesLinks(allQuests.map((aq) => ({
    id: aq.id, series: aq.data.series, order: aq.data.order,
    versionId: aq.data.version.id, versionDate: dateOf.get(aq.data.version.id) ?? 0,
    title: aq.data.title,
  })));
```

返回对象中 `avatar` 行后加：

```ts
      seriesPrev: seriesLinks.get(q.id)?.prev, seriesNext: seriesLinks.get(q.id)?.next,
```

- [ ] **Step 3: 验证（无新测试，类型与构建守护）**

Run: `npm test && npm run build`
Expected: 既有测试全绿；build 成功（series 可选，存量数据不受影响）

- [ ] **Step 4: Commit**

```bash
git add src/content.config.ts src/lib/build-canvas-data.ts
git commit -m "feat: quests schema 增加 series 字段并接入画布数据"
```

---

### Task 3: 布局器生成幽灵节点与虚线边

**Files:**
- Modify: `src/lib/canvas-layout.ts`
- Test: `tests/canvas-layout.test.ts`（追加用例）

**Interfaces:**
- Consumes: `CanvasQuestData.seriesPrev / seriesNext`（Task 1/2）
- Produces:
  `CanvasNode.type` 扩为 `'archon' | 'branch' | 'seriesLink'`；`CanvasNode.data` 类型为 `CanvasQuestData | SeriesLinkData`；
  `SeriesLinkData = { targetQuestId: string; targetVersion: string; label: string; direction: 'prev' | 'next' }`（导出自 canvas-layout.ts）；
  `CanvasEdge` 增加可选 `kind?: 'series'`；
  幽灵节点 id 约定：`{questId}-series-prev` / `{questId}-series-next`（Task 4 靠后缀识别边的方向）

- [ ] **Step 1: 追加失败测试**

`tests/canvas-layout.test.ts` 末尾追加（`q` 工厂沿用文件里现有的）：

```ts
describe('series 幽灵节点', () => {
  const withNext = {
    ...q('w1', 'world', 110, 'a1'),
    seriesNext: { questId: 'wx', title: '未完成的喜剧', version: '4.1' },
  };
  const withPrev = {
    ...q('w1', 'world', 110, 'a1'),
    seriesPrev: { questId: 'wp', title: '藻海的寻踪', version: '4.0' },
  };

  it('seriesNext 生成右下幽灵节点与 node→ghost 虚线边', () => {
    const { nodes, edges } = layoutVersionCanvas([q('a1', 'archon', 100), withNext]);
    const ghost = nodes.find((n) => n.id === 'w1-series-next')!;
    expect(ghost.type).toBe('seriesLink');
    expect(ghost.position).toEqual({ x: 60 + 400, y: 384 + 56 });
    expect(ghost.data).toMatchObject({ targetQuestId: 'wx', targetVersion: '4.1', direction: 'next' });
    expect((ghost.data as any).label).toContain('4.1');
    expect(edges).toContainEqual({ id: 'e-w1-w1-series-next', source: 'w1', target: 'w1-series-next', kind: 'series' });
  });

  it('seriesPrev 生成右上幽灵节点与 ghost→node 虚线边', () => {
    const { nodes, edges } = layoutVersionCanvas([q('a1', 'archon', 100), withPrev]);
    const ghost = nodes.find((n) => n.id === 'w1-series-prev')!;
    expect(ghost.position).toEqual({ x: 60 + 400, y: 384 - 30 });
    expect(edges).toContainEqual({ id: 'e-w1-series-prev-w1', source: 'w1-series-prev', target: 'w1', kind: 'series' });
  });

  it('幽灵节点不参与干线堆叠（后续分支 y 不受影响）', () => {
    const { nodes } = layoutVersionCanvas([q('a1', 'archon', 100), withNext, q('w2', 'world', 120, 'a1')]);
    expect(nodes.find((n) => n.id === 'w2')!.position).toEqual({ x: 60, y: 534 });
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/canvas-layout.test.ts`
Expected: 新增 3 例 FAIL，旧 6 例 PASS

- [ ] **Step 3: 实现**

`src/lib/canvas-layout.ts`：

常量区加：

```ts
const SERIES_DX = 400;   // 幽灵节点挂在系列节点右侧
const SERIES_DY_PREV = -30;
const SERIES_DY_NEXT = 56;
```

类型改为：

```ts
export interface SeriesLinkData {
  targetQuestId: string; targetVersion: string; label: string; direction: 'prev' | 'next';
}
export interface CanvasNode {
  id: string; type: 'archon' | 'branch' | 'seriesLink';
  position: { x: number; y: number }; data: CanvasQuestData | SeriesLinkData;
}
export interface CanvasEdge { id: string; source: string; target: string; kind?: 'series' }
```

`layoutVersionCanvas` 中分支循环体末尾（`lastInStack.set(key, b.id);` 之后、循环结束前）加：

```ts
    // 跨版本任务线：幽灵节点挂右侧，不进干线堆叠
    const pos = nodes.at(-1)!.position;
    if (b.seriesPrev) {
      const id = `${b.id}-series-prev`;
      nodes.push({
        id, type: 'seriesLink',
        position: { x: pos.x + SERIES_DX, y: pos.y + SERIES_DY_PREV },
        data: {
          targetQuestId: b.seriesPrev.questId, targetVersion: b.seriesPrev.version,
          label: `← 接 ${b.seriesPrev.version}「${b.seriesPrev.title}」`, direction: 'prev',
        },
      });
      edges.push({ id: `e-${id}-${b.id}`, source: id, target: b.id, kind: 'series' });
    }
    if (b.seriesNext) {
      const id = `${b.id}-series-next`;
      nodes.push({
        id, type: 'seriesLink',
        position: { x: pos.x + SERIES_DX, y: pos.y + SERIES_DY_NEXT },
        data: {
          targetQuestId: b.seriesNext.questId, targetVersion: b.seriesNext.version,
          label: `→ 续于 ${b.seriesNext.version}「${b.seriesNext.title}」`, direction: 'next',
        },
      });
      edges.push({ id: `e-${b.id}-${id}`, source: b.id, target: id, kind: 'series' });
    }
```

注意：`pos` 必须在幽灵节点 push 之前取（`nodes.at(-1)` 是刚 push 的分支节点本身）。为避免顺序错误，取 `pos` 的语句紧跟分支节点 push 之后。

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/canvas-layout.test.ts`
Expected: 9 例全 PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/canvas-layout.ts tests/canvas-layout.test.ts
git commit -m "feat: 画布布局生成 series 幽灵节点与虚线边"
```

---

### Task 4: 幽灵节点组件、虚线样式与 focus 聚焦

**Files:**
- Modify: `src/components/canvas-nodes.tsx`（SeriesLinkNode + Branch 右侧 Handle）
- Modify: `src/components/VersionCanvas.tsx`（虚线边样式 + `?focus=` 聚焦）
- Modify: `src/styles/global.css`（focus-pulse 动画）
- Test: `tests/canvas-nodes.test.tsx`（追加用例）

**Interfaces:**
- Consumes: Task 3 的 `SeriesLinkData`、边 `kind: 'series'`、幽灵节点 id 后缀约定
- Produces: `nodeTypes` 注册 `seriesLink`；Branch 隐藏 Handle id：source `right`、target `right-t`；幽灵节点左侧 source Handle id `out`

- [ ] **Step 1: 追加失败测试**

`tests/canvas-nodes.test.tsx` import 行加 `SeriesLinkNode`，末尾追加：

```tsx
describe('SeriesLinkNode', () => {
  it('渲染跳转链接并携带 focus 参数', () => {
    render(<SeriesLinkNode data={{
      targetQuestId: 'wq-unfinished-comedy-1', targetVersion: '4.1',
      label: '→ 续于 4.1「未完成的喜剧」', direction: 'next',
    }} />);
    const a = screen.getByRole('link', { name: '→ 续于 4.1「未完成的喜剧」' });
    expect(a).toHaveAttribute('href', '/versions/4.1?focus=wq-unfinished-comedy-1');
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/canvas-nodes.test.tsx`
Expected: 新用例 FAIL（SeriesLinkNode 未导出）

- [ ] **Step 3: 实现节点组件**

`src/components/canvas-nodes.tsx`：

import 行补 `SeriesLinkData`：

```ts
import type { SeriesLinkData } from '@/lib/canvas-layout';
```

`BranchQuestNode` 之后加：

```tsx
export function SeriesLinkNode({ data }: { data: SeriesLinkData }) {
  return (
    <a
      href={`/versions/${data.targetVersion}?focus=${data.targetQuestId}`}
      className="glow-hover block w-[260px] cursor-pointer rounded-full border border-dashed border-[#7aa0d9]/70 bg-[#101622]/85 px-4 py-2 text-center text-xs tracking-wide text-[#a9c3ea]"
    >
      {data.label}
    </a>
  );
}
```

`BranchFlowNode` 的 Handle 区追加两个隐藏 Handle：

```tsx
      <Handle type="source" position={Position.Right} id="right" style={handleStyle} />
      <Handle type="target" position={Position.Right} id="right-t" style={handleStyle} />
```

新增 Flow 包装并注册：

```tsx
function SeriesLinkFlowNode({ data }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Left} id="out" style={handleStyle} />
      <SeriesLinkNode data={data as unknown as SeriesLinkData} />
    </>
  );
}

export const nodeTypes = { archon: ArchonFlowNode, branch: BranchFlowNode, seriesLink: SeriesLinkFlowNode };
```

- [ ] **Step 4: VersionCanvas 虚线样式与 focus**

`src/components/VersionCanvas.tsx` 整体调整：

```tsx
import { useCallback, useMemo, useState } from 'react';
import { ReactFlow, type Node, type ReactFlowInstance } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { nodeTypes } from '@/components/canvas-nodes';
import { QuestPanel } from '@/components/quest-panel';
import { SpoilerProvider } from '@/components/spoiler';

const edgeStyle = { stroke: 'rgba(255,255,255,.6)', strokeWidth: 1.25 };
const seriesEdgeStyle = { stroke: 'rgba(122,160,217,.85)', strokeWidth: 1.25, strokeDasharray: '6 4' };

export default function VersionCanvas({ quests }: { quests: CanvasQuestData[] }) {
  const { nodes, edges } = useMemo(() => layoutVersionCanvas(quests), [quests]);
  const [selected, setSelected] = useState<CanvasQuestData | null>(null);
  // 跨版本跳转落地：?focus=<questId> 时居中、高亮并直接打开详情面板
  const [focusId] = useState(() =>
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('focus'));

  const onNodeClick = useCallback((_: unknown, node: Node) => {
    if (node.type === 'seriesLink') return; // 幽灵节点自身是 <a>，交给浏览器跳转
    setSelected(node.data as unknown as CanvasQuestData);
  }, []);

  const flowNodes = useMemo(
    () => nodes.map((n) => (n.id === focusId ? { ...n, className: 'focus-pulse' } : n)),
    [nodes, focusId]);

  const styledEdges = useMemo(() => {
    const branchIds = new Set(nodes.filter((n) => n.type === 'branch').map((n) => n.id));
    return edges.map((e) => {
      if (e.kind === 'series') {
        const fromGhost = e.source.endsWith('-series-prev');
        return {
          ...e, type: 'straight', style: seriesEdgeStyle,
          ...(fromGhost ? { sourceHandle: 'out', targetHandle: 'right-t' } : { sourceHandle: 'right' }),
        };
      }
      return { ...e, type: 'straight', style: edgeStyle, ...(branchIds.has(e.target) ? { sourceHandle: 'down' } : {}) };
    });
  }, [nodes, edges]);

  const onInit = useCallback((inst: ReactFlowInstance) => {
    if (!focusId) return;
    const n = nodes.find((x) => x.id === focusId);
    if (!n) return;
    inst.setCenter(n.position.x + 180, n.position.y + 60, { zoom: 1, duration: 600 });
    setSelected(n.data as CanvasQuestData);
  }, [focusId, nodes]);

  return (
    <SpoilerProvider>
      <div className="h-[calc(100vh-120px)] w-full">
        <ReactFlow
          nodes={flowNodes}
          edges={styledEdges}
          nodeTypes={nodeTypes}
          nodesDraggable={false} nodesConnectable={false} elementsSelectable
          fitView minZoom={0.2} maxZoom={1.5}
          onInit={onInit}
          onNodeClick={onNodeClick}
          proOptions={{ hideAttribution: false }}
        />
      </div>
      <QuestPanel quest={selected} onClose={() => setSelected(null)} />
    </SpoilerProvider>
  );
}
```

`src/styles/global.css` 的 `.glow-hover` 块后加：

```css
/* 跨版本跳转落地高亮：金色描边脉冲三次 */
.focus-pulse { border-radius: 8px; animation: focus-pulse 1.2s ease-in-out 3; }
@keyframes focus-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(217, 185, 106, 0); }
  50% { box-shadow: 0 0 0 6px rgba(217, 185, 106, 0.55); }
}
```

- [ ] **Step 5: 运行测试与构建**

Run: `npm test && npm run build`
Expected: 全绿（含新用例）；build 成功

- [ ] **Step 6: Commit**

```bash
git add src/components/canvas-nodes.tsx src/components/VersionCanvas.tsx src/styles/global.css tests/canvas-nodes.test.tsx
git commit -m "feat: series 幽灵节点组件与跨版本 focus 聚焦"
```

---

### Task 5: 传说任务侧脸头像 UI

**Files:**
- Modify: `src/components/canvas-nodes.tsx`（BranchQuestNode 头像改为 story 专属侧脸样式）
- Test: `tests/canvas-nodes.test.tsx`（追加用例）

**Interfaces:**
- Consumes: `CanvasQuestData.avatar`（build-canvas-data 已取 `characters[0].avatar`，无需改动）

- [ ] **Step 1: 追加失败测试**

```tsx
describe('分支卡头像', () => {
  const withAvatar = { ...base, id: 's1', title: '被遗忘的怪盗', avatar: '/avatars/lyney.png' };

  it('story 类型显示侧脸头像', () => {
    render(<SpoilerProvider><BranchQuestNode data={{ ...withAvatar, type: 'story' }} /></SpoilerProvider>);
    expect(screen.getByTestId('side-avatar')).toHaveAttribute('src', '/avatars/lyney.png');
  });

  it('world 类型即使有 avatar 也不显示头像', () => {
    render(<SpoilerProvider><BranchQuestNode data={{ ...withAvatar, type: 'world' }} /></SpoilerProvider>);
    expect(screen.queryByTestId('side-avatar')).toBeNull();
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/canvas-nodes.test.tsx`
Expected: 新 2 例 FAIL（现实现是圆形样式且不分 type，无 testid）

- [ ] **Step 3: 实现**

`BranchQuestNode` 中头像段替换为（`.title-bar` 无 overflow 裁剪，负 margin 让头部探出条形框上沿）：

```tsx
        {data.type === 'story' && data.avatar && (
          <img src={data.avatar} alt="" data-testid="side-avatar"
            className="relative z-10 -my-2.5 h-[52px] w-[52px] shrink-0 object-contain object-bottom drop-shadow-[0_2px_4px_rgba(10,12,40,.55)]" />
        )}
```

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/canvas-nodes.test.tsx`
Expected: 全 PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/canvas-nodes.tsx tests/canvas-nodes.test.tsx
git commit -m "feat: 传说任务卡标题条显示游戏侧脸头像"
```

---

### Task 6: fetch-avatars 素材管线

**Files:**
- Create: `src/lib/fetch-avatars-core.ts`（纯函数）
- Create: `scripts/fetch-avatars.ts`（CLI）
- Create: `tests/fixtures/agd/ExcelBinOutput/AvatarExcelConfigData.json`
- Modify: `package.json`（scripts 加 `"fetch-avatars": "tsx scripts/fetch-avatars.ts"`）
- Test: `tests/fetch-avatars.test.ts`

**Interfaces:**
- Produces: `resolveSideIcons(characters: Array<{id: string; name: string}>, agd: {avatars: any[]; textMap: Record<string, string>}): { matches: Array<{id: string; sideIconName: string}>; warnings: string[] }`

- [ ] **Step 1: 写 fixture 与失败测试**

`tests/fixtures/agd/ExcelBinOutput/AvatarExcelConfigData.json`：

```json
[
  { "id": 10000084, "nameTextMapHash": 111, "sideIconName": "UI_AvatarIcon_Side_Liney" },
  { "id": 10000085, "nameTextMapHash": 222, "sideIconName": "UI_AvatarIcon_Side_Wriothesley" },
  { "id": 10000999, "nameTextMapHash": 333 }
]
```

`tests/fetch-avatars.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveSideIcons } from '@/lib/fetch-avatars-core';

const avatars = JSON.parse(readFileSync('tests/fixtures/agd/ExcelBinOutput/AvatarExcelConfigData.json', 'utf8'));
const textMap = { '111': '林尼', '222': '莱欧斯利', '333': '残缺条目' };

describe('resolveSideIcons', () => {
  it('按中文名匹配出侧脸图标名', () => {
    const { matches } = resolveSideIcons([{ id: 'lyney', name: '林尼' }], { avatars, textMap });
    expect(matches).toEqual([{ id: 'lyney', sideIconName: 'UI_AvatarIcon_Side_Liney' }]);
  });

  it('匹配不到的角色进 warnings 不进 matches', () => {
    const { matches, warnings } = resolveSideIcons([{ id: 'dainsleif', name: '戴因斯雷布' }], { avatars, textMap });
    expect(matches).toEqual([]);
    expect(warnings[0]).toContain('dainsleif');
  });

  it('缺 sideIconName 的条目（字段混淆）被忽略', () => {
    const { matches } = resolveSideIcons([{ id: 'x', name: '残缺条目' }], { avatars, textMap });
    expect(matches).toEqual([]);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/fetch-avatars.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现纯函数**

`src/lib/fetch-avatars-core.ts`：

```ts
// 按角色中文名从 AGD AvatarExcelConfigData 匹配侧脸图标名（纯函数，CLI 与测试共用）。
// 字段可能被混淆缺失：缺 sideIconName 或名字解析不出的条目直接忽略。
export interface AvatarMatch { id: string; sideIconName: string }

export function resolveSideIcons(
  characters: Array<{ id: string; name: string }>,
  agd: { avatars: any[]; textMap: Record<string, string> },
): { matches: AvatarMatch[]; warnings: string[] } {
  const byName = new Map<string, string>();
  for (const a of agd.avatars) {
    const name = agd.textMap[String(a.nameTextMapHash)];
    if (name && typeof a.sideIconName === 'string' && a.sideIconName && !byName.has(name)) {
      byName.set(name, a.sideIconName);
    }
  }
  const matches: AvatarMatch[] = [];
  const warnings: string[] = [];
  for (const c of characters) {
    const icon = byName.get(c.name);
    if (icon) matches.push({ id: c.id, sideIconName: icon });
    else warnings.push(`${c.id}(${c.name}): AGD 中无同名可实装角色，跳过`);
  }
  return { matches, warnings };
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/fetch-avatars.test.ts`
Expected: PASS（3 例）

- [ ] **Step 5: 写 CLI**

`scripts/fetch-avatars.ts`：

```ts
/**
 * 角色侧脸头像抓取 CLI（npm run fetch-avatars）。
 * AGD 解析中文名→sideIconName，从 enka.network 游戏 UI CDN 下载 PNG 到 public/avatars/，
 * 成功后回写角色 YAML 的 avatar 字段。幂等：已有 avatar 且文件存在则跳过。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse, stringify } from 'yaml';
import { resolveSideIcons } from '../src/lib/fetch-avatars-core';

const AGD = process.env.AGD_PATH ?? 'D:/ProgramSource2/AnimeGameData';
const DIR = 'content/characters';
const OUT = 'public/avatars';
mkdirSync(OUT, { recursive: true });

const readJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const textMap: Record<string, string> = readJson(join(AGD, 'TextMap/TextMapCHS.json'));
const mediumPath = join(AGD, 'TextMap/TextMap_MediumCHS.json');
if (existsSync(mediumPath)) Object.assign(textMap, readJson(mediumPath));
const avatars = readJson(join(AGD, 'ExcelBinOutput/AvatarExcelConfigData.json'));

const chars = readdirSync(DIR).filter((f) => f.endsWith('.yaml')).map((f) => ({
  file: join(DIR, f), id: basename(f, '.yaml'),
  data: parse(readFileSync(join(DIR, f), 'utf8')),
}));
const { matches, warnings } = resolveSideIcons(
  chars.map((c) => ({ id: c.id, name: c.data.name })), { avatars, textMap });
for (const w of warnings) console.warn(`✗ ${w}`);

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
for (const m of matches) {
  const c = chars.find((x) => x.id === m.id)!;
  const png = join(OUT, `${m.id}.png`);
  if (c.data.avatar && existsSync(png)) continue;
  try {
    const res = await fetch(`https://enka.network/ui/${m.sideIconName}.png`);
    if (!res.ok) throw new Error(`头像下载失败 HTTP ${res.status}`);
    writeFileSync(png, Buffer.from(await res.arrayBuffer()));
    c.data.avatar = `/avatars/${m.id}.png`;
    writeFileSync(c.file, stringify(c.data));
    console.log(`✓ ${m.id}: ${m.sideIconName}`);
  } catch (e) {
    console.warn(`✗ ${m.id}: ${(e as Error).message}（保留旧数据继续）`);
  }
  await sleep(300);
}
console.log('完成');
```

`package.json` scripts 中 `fetch-bili` 行后加：

```json
    "fetch-avatars": "tsx scripts/fetch-avatars.ts",
```

- [ ] **Step 6: 实际运行**

Run: `npm run fetch-avatars`
Expected: 实装角色逐个 `✓`（约 20 个）；`dainsleif` 等非实装角色 `✗ 警告`；`public/avatars/*.png` 落盘；角色 YAML 回写 `avatar` 字段

- [ ] **Step 7: Commit**

```bash
git add src/lib/fetch-avatars-core.ts scripts/fetch-avatars.ts tests/fetch-avatars.test.ts tests/fixtures/agd/ExcelBinOutput/AvatarExcelConfigData.json package.json content/characters public/avatars
git commit -m "feat: 角色侧脸头像抓取脚本与素材落盘"
```

---

### Task 7: series 数据打标、孤儿警告与全量验证

**Files:**
- Modify: `content/quests/wq-narzissenkreuz-1.yaml`、`content/quests/wq-unfinished-comedy-1.yaml`、`content/quests/wq-narzissenkreuz-2.yaml`（各加一行 `series: narzissenkreuz`）
- Modify: `scripts/check-refs.ts`（series 孤儿警告）

**Interfaces:**
- Consumes: Task 2 的 schema 字段

- [ ] **Step 1: 三个任务打标**

三个 YAML 的 `order` 行后各加：

```yaml
series: narzissenkreuz
```

- [ ] **Step 2: check-refs 孤儿警告**

`scripts/check-refs.ts` 引用检查段（`errors.push(...checkReferences(db));`）之后加：

```ts
// 4) series 孤儿检测：全库只出现一次的 series 多半是打错了字（仅警告，不阻断构建）
const seriesCount = new Map<string, number>();
for (const data of Object.values(quests)) {
  if (data.series) seriesCount.set(data.series, (seriesCount.get(data.series) ?? 0) + 1);
}
for (const [s, n] of seriesCount) {
  if (n === 1) console.warn(`警告: series "${s}" 只有一个成员，请确认不是拼写错误`);
}
```

- [ ] **Step 3: 全量验证**

Run: `npm test && npm run build`
Expected: 测试全绿；`引用校验通过` 且无 series 警告；build 成功

- [ ] **Step 4: 浏览器实测（verify）**

Run: `npm run dev`，浏览器打开：
1. `/versions/4.0`：水仙节点右侧出现「→ 续于 4.1「未完成的喜剧」」虚线胶囊；
2. 点击胶囊 → 落到 `/versions/4.1?focus=wq-unfinished-comedy-1`：视口居中、金色脉冲、详情面板已打开；4.1 节点两侧有「← 接 4.0」「→ 续于 4.2」；
3. 任一版本页（如 `/versions/4.6`）：传说任务卡标题条左侧出现侧脸头像且头部探出条框；世界任务卡无头像。

- [ ] **Step 5: Commit**

```bash
git add content/quests/wq-narzissenkreuz-1.yaml content/quests/wq-unfinished-comedy-1.yaml content/quests/wq-narzissenkreuz-2.yaml scripts/check-refs.ts
git commit -m "feat: 水仙十字三段打 series 标并增加孤儿警告"
```

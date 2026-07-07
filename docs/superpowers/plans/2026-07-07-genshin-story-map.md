# 原神剧情游玩顺序导航站 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建成覆盖原神全版本的「旅行历程」风格游玩/观看顺序导航站：版本流程画布 + 人物/伏笔关联跳转 + PV/二创聚合。

**Architecture:** Astro 5 静态站 + React 19 岛屿。内容为 git 管理的 YAML（五类实体：版本/任务/人物/伏笔/视频），Content Collections + Zod 构建期校验；版本画布用 React Flow + 自研确定性列布局（**对 spec §4 的实现细化**：悬挂式分支不适合 dagre 的 rank 模型，改为纯函数列布局，保持"无手工坐标"的设计意图且可单元测试）；两个数据脚本（AnimeGameData 骨架提取、B站元数据抓取）。

**Tech Stack:** Astro 5、@astrojs/react (React 19)、Tailwind CSS 4 (@tailwindcss/vite)、@xyflow/react 12、cytoscape、astro-pagefind、yaml、tsx、Vitest + Testing Library。

**Spec:** `docs/superpowers/specs/2026-07-07-genshin-story-map-design.md`

## Global Constraints

- Node.js ≥ 20，TypeScript strict 模式
- 内容文件一律放 `content/`（不在 `src/` 内），封面图放 `public/covers/`，统一 WebP 宽 640px（脚本抓取的 jpg 封面可后续批量转换，不阻塞）
- **仓库绝不提交 AnimeGameData 原始文件**（.gitignore 隔离），页脚注明"素材版权归米哈游所有"
- 视频一律封面卡片 + 新窗口跳转 `https://www.bilibili.com/video/{bv}`，不做内嵌播放
- 视觉基调：蓝紫渐变星空（#2e3a8c→#4a5fc1→#7a6fd8）、金色 #d9b96a、米白 #f7f3e8、MiSans 字体
- UI 文案全部中文
- 剧透内容默认模糊，全局开关记忆于 localStorage key `showSpoilers`
- 提交信息用 conventional commits（feat/fix/chore/docs），每个任务至少一次提交

---

### Task 1: 项目脚手架与主题基座

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `tests/setup.ts`

**Interfaces:**
- Produces: `BaseLayout.astro`（props: `title: string`），全局 CSS 类 `.bg-teyvat`（星空底）、`.card-corners`（金色角饰）、`.title-bar`（米白标题条）、`.spoiler-blur`；后续所有页面复用。

- [ ] **Step 1: 初始化项目与依赖**

```powershell
cd D:\ProgramSource2\genshin-story-map
npm init -y
npm install astro @astrojs/react react react-dom tailwindcss @tailwindcss/vite @xyflow/react cytoscape yaml astro-pagefind
npm install -D typescript tsx vitest jsdom @vitejs/plugin-react @testing-library/react @testing-library/jest-dom @types/react @types/react-dom @types/cytoscape
```

- [ ] **Step 2: 写配置文件**

`package.json` 的 scripts 段替换为：

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "npm run check:refs && astro build",
    "preview": "astro preview",
    "check:refs": "tsx scripts/check-refs.ts",
    "extract": "tsx scripts/extract-quests.ts",
    "fetch-bili": "tsx scripts/fetch-bili.ts",
    "test": "vitest run"
  }
}
```

`astro.config.mjs`：

```js
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import pagefind from 'astro-pagefind';

export default defineConfig({
  site: 'https://example.pages.dev', // 部署后替换为正式域名
  integrations: [react(), pagefind()],
  vite: { plugins: [tailwindcss()] },
});
```

`tsconfig.json`：

```json
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src", "scripts", "tests"]
}
```

`vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', setupFiles: 'tests/setup.ts' },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
});
```

`tests/setup.ts`：

```ts
import '@testing-library/jest-dom/vitest';
```

`.gitignore`：

```
node_modules/
dist/
.astro/
.env
# 解包数据绝不入库
AnimeGameData/
animegamedata*/
```

- [ ] **Step 3: 写全局样式（视觉基调）**

`src/styles/global.css`：

```css
@import "tailwindcss";

@theme {
  --color-night-1: #2e3a8c;
  --color-night-2: #4a5fc1;
  --color-night-3: #7a6fd8;
  --color-gold: #d9b96a;
  --color-cream: #f7f3e8;
  --font-sans: "MiSans", "PingFang SC", "Microsoft YaHei", sans-serif;
}

/* MiSans via jsdelivr（misans npm 包），加载失败自动回落系统字体 */
@font-face {
  font-family: "MiSans";
  src: url("https://cdn.jsdelivr.net/npm/misans@4.1.0/lib/Normal/MiSans-Regular.min.woff2") format("woff2");
  font-weight: 400;
  font-display: swap;
}
@font-face {
  font-family: "MiSans";
  src: url("https://cdn.jsdelivr.net/npm/misans@4.1.0/lib/Normal/MiSans-Semibold.min.woff2") format("woff2");
  font-weight: 600;
  font-display: swap;
}

/* 星空底：渐变 + 两层漂浮光点 */
.bg-teyvat {
  background: linear-gradient(160deg, var(--color-night-1) 0%, var(--color-night-2) 45%, var(--color-night-3) 100%);
  position: relative;
  min-height: 100vh;
}
.bg-teyvat::before,
.bg-teyvat::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image:
    radial-gradient(2px 2px at 20% 30%, rgba(255,255,255,.8), transparent),
    radial-gradient(1.5px 1.5px at 60% 70%, rgba(255,255,255,.6), transparent),
    radial-gradient(2px 2px at 80% 20%, rgba(255,255,255,.7), transparent),
    radial-gradient(1px 1px at 40% 85%, rgba(255,255,255,.5), transparent);
  background-size: 600px 600px;
  animation: drift 60s linear infinite;
}
.bg-teyvat::after {
  background-size: 900px 900px;
  animation-duration: 95s;
  opacity: .5;
}
@keyframes drift {
  from { transform: translateY(0); }
  to { transform: translateY(-600px); }
}

/* 金色四角装饰（旅行历程卡片角标） */
.card-corners { position: relative; }
.card-corners::before, .card-corners::after,
.card-corners > .corner-b::before, .card-corners > .corner-b::after {
  content: "✕";
  position: absolute;
  color: var(--color-gold);
  font-size: 10px;
  line-height: 1;
}
.card-corners::before { top: 4px; left: 4px; }
.card-corners::after { top: 4px; right: 4px; }
.card-corners > .corner-b::before { bottom: 4px; left: 4px; }
.card-corners > .corner-b::after { bottom: 4px; right: 4px; }

/* 米白标题条（金色左缘） */
.title-bar {
  background: var(--color-cream);
  border-left: 4px solid var(--color-gold);
  color: #3a3226;
}

/* hover 微光浮起 */
.glow-hover { transition: transform .2s ease, box-shadow .2s ease; }
.glow-hover:hover {
  transform: translateY(-3px);
  box-shadow: 0 0 18px rgba(217, 185, 106, .45);
}

/* 剧透模糊 */
.spoiler-blur { filter: blur(14px); transition: filter .3s ease; }
```

- [ ] **Step 4: 写基础布局与首页**

`src/layouts/BaseLayout.astro`：

```astro
---
import '@/styles/global.css';
interface Props { title: string }
const { title } = Astro.props;
const nav = [
  ['/', '首页'], ['/timeline', '剧情总览'], ['/connections', '关联网络'],
  ['/videos', 'PV库'], ['/fanworks', '二创精选'], ['/guide', '萌新指南'], ['/search', '搜索'],
];
---
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title} · 提瓦特旅行历程</title>
  </head>
  <body class="bg-teyvat text-white font-sans">
    <header class="relative z-10 flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4 backdrop-blur-sm bg-white/5">
      <a href="/" class="text-lg font-semibold text-[--color-gold]">提瓦特旅行历程</a>
      <nav class="flex flex-wrap gap-4 text-sm text-white/80">
        {nav.map(([href, label]) => <a href={href} class="hover:text-[--color-gold]">{label}</a>)}
      </nav>
    </header>
    <main class="relative z-10" data-pagefind-body>
      <slot />
    </main>
    <footer class="relative z-10 px-6 py-8 text-center text-xs text-white/50">
      本站为非营利性同人导航站 · 游戏素材与视频版权归米哈游所有 · 视频均跳转 B 站原页面观看
    </footer>
  </body>
</html>
```

`src/pages/index.astro`：

```astro
---
import BaseLayout from '@/layouts/BaseLayout.astro';
---
<BaseLayout title="首页">
  <section class="mx-auto max-w-3xl px-6 py-16 text-center">
    <h1 class="text-4xl font-semibold text-[--color-gold]">提瓦特旅行历程</h1>
    <p class="mt-4 text-white/80">《原神》全版本剧情游玩/观看顺序导航：先看什么 PV、做什么任务、通关后看什么。</p>
    <a href="/timeline" class="title-bar glow-hover mt-8 inline-block rounded px-6 py-3 font-semibold">进入剧情总览 →</a>
  </section>
</BaseLayout>
```

- [ ] **Step 5: 验证构建与开发服务器**

Run: `npm run build`（此时 `scripts/check-refs.ts` 尚不存在，先临时用 `npx astro build`）
Expected: 构建成功，`dist/index.html` 存在且包含"提瓦特旅行历程"

- [ ] **Step 6: Commit**

```powershell
git add -A && git commit -m "feat: Astro+React+Tailwind 脚手架与星空主题基座"
```

---

### Task 2: 内容模型（Content Collections + Zod）与打样数据

**Files:**
- Create: `src/content.config.ts`, `content/versions/5.0.yaml`, `content/quests/aq-5-0-1.yaml`, `content/quests/lq-mualani-1.yaml`, `content/quests/wq-natlan-1.yaml`, `content/characters/mavuika.yaml`, `content/characters/mualani.yaml`, `content/foreshadows/khaenriah-cataclysm.yaml`, `content/videos/v-5-0-pv.yaml`, `content/videos/v-mualani-demo.yaml`, `content/videos/v-5-0-ep.yaml`, `content/pages/guide.md`

**Interfaces:**
- Produces: collections `versions/quests/characters/foreshadows/videos/pages`，schema 字段与 spec §3 一致；`reference()` 保证跨集合引用存在性（构建期校验）。后续任务经 `getCollection('quests')` 等消费。

- [ ] **Step 1: 写 content.config.ts**

`src/content.config.ts`：

```ts
import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const step = z.object({
  when: z.enum(['before', 'play', 'after']),
  label: z.string(),
  video: reference('videos').optional(),
  image: z.string().optional(),
  spoiler: z.boolean().default(false),
});

const versions = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/versions' }),
  schema: z.object({
    name: z.string(),
    chapter: z.string(),
    region: z.string(),
    releaseDate: z.coerce.date(),
    pv: z.array(reference('videos')).default([]),
    characterDemos: z.array(reference('videos')).default([]),
  }),
});

const quests = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/quests' }),
  schema: z.object({
    type: z.enum(['archon', 'story', 'world', 'event']),
    title: z.string(),
    chapter: z.string(),
    version: reference('versions'),
    region: z.string(),
    order: z.number(),
    anchor: reference('quests').optional(), // 非 archon 任务悬挂的主线节点
    cover: z.string().optional(),
    duration: z.string().optional(),
    note: z.string().optional(),
    characters: z.array(reference('characters')).default([]),
    prerequisites: z.array(reference('quests')).default([]),
    steps: z.array(step).default([]),
    fanworks: z.array(reference('videos')).default([]),
  }),
});

const characters = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/characters' }),
  schema: z.object({
    name: z.string(),
    region: z.string(),
    avatar: z.string().optional(),
    bio: z.string().optional(),
  }),
});

const foreshadows = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/foreshadows' }),
  schema: z.object({
    title: z.string(),
    plantedAt: z.array(z.object({
      quest: reference('quests'), desc: z.string(), spoiler: z.boolean().default(false),
    })).default([]),
    revealedAt: z.array(z.object({
      quest: reference('quests'), desc: z.string(), spoiler: z.boolean().default(true),
    })).default([]),
    characters: z.array(reference('characters')).default([]),
  }),
});

const videos = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/videos' }),
  schema: z.object({
    bv: z.string().regex(/^BV[0-9A-Za-z]+$/),
    type: z.enum(['versionPV', 'charDemo', 'storyPV', 'ep', 'short', 'fanwork']),
    title: z.string().optional(),   // fetch-bili 脚本自动填充
    cover: z.string().optional(),   // fetch-bili 下载后填充本地路径
    note: z.string().optional(),    // 二创推荐语
    spoiler: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/pages' }),
  schema: z.object({ title: z.string() }),
});

export const collections = { versions, quests, characters, foreshadows, videos, pages };
```

- [ ] **Step 2: 写打样内容（5.0 版本切片，标题为示意，后续由提取脚本+人工校正）**

`content/versions/5.0.yaml`：

```yaml
name: 炽烈的还魂之诗
chapter: 第五章·第一幕
region: natlan
releaseDate: 2024-08-28
pv: [v-5-0-pv]
characterDemos: [v-mualani-demo]
```

`content/quests/aq-5-0-1.yaml`：

```yaml
type: archon
title: 炽烈的还魂之诗
chapter: 第五章·第一幕
version: "5.0"
region: natlan
order: 100
duration: 约7小时
characters: [mavuika, mualani]
steps:
  - { when: before, label: 版本PV, video: v-5-0-pv }
  - { when: play, label: 做任务 }
  - { when: after, label: EP, video: v-5-0-ep, spoiler: true }
```

`content/quests/lq-mualani-1.yaml`：

```yaml
type: story
title: 玛拉之水
chapter: 沉玉之章 第一幕
version: "5.0"
region: natlan
order: 110
anchor: aq-5-0-1
duration: 约1.5小时
characters: [mualani]
steps:
  - { when: before, label: 角色演示, video: v-mualani-demo }
  - { when: play, label: 做任务 }
```

`content/quests/wq-natlan-1.yaml`：

```yaml
type: world
title: 遗火复燃
chapter: 纳塔世界任务
version: "5.0"
region: natlan
order: 120
anchor: aq-5-0-1
duration: 约2小时
```

`content/characters/mavuika.yaml`：

```yaml
name: 玛薇卡
region: natlan
bio: 纳塔的火神，「战争」的神明。
```

`content/characters/mualani.yaml`：

```yaml
name: 玛拉妮
region: natlan
bio: 悠然轻策的浪船向导。
```

`content/foreshadows/khaenriah-cataclysm.yaml`：

```yaml
title: 坎瑞亚大灾变的真相
plantedAt:
  - { quest: aq-5-0-1, desc: 深渊力量在纳塔的活动首次与五百年前灾变直接关联 }
revealedAt: []
characters: [mavuika]
```

`content/videos/v-5-0-pv.yaml`：

```yaml
bv: BV1yYWDeVEeZ
type: versionPV
```

`content/videos/v-mualani-demo.yaml`：

```yaml
bv: BV1jJWDe4E9Y
type: charDemo
```

`content/videos/v-5-0-ep.yaml`：

```yaml
bv: BV1PgWDe2Eqd
type: ep
spoiler: true
```

`content/pages/guide.md`：

```markdown
---
title: 萌新指南
---

## 这个站怎么用

1. 打开「剧情总览」选择你玩到的版本。
2. 在版本画布里按顺序：先看标了「先看」的 PV → 做任务 → 通关后看标了「通关后看」的内容。
3. 带模糊的卡片是剧透内容，点右上角开关显示。
```

- [ ] **Step 3: 验证 schema 生效（负向测试）**

临时把 `content/quests/aq-5-0-1.yaml` 的 `video: v-5-0-pv` 改成 `video: v-not-exist`，运行 `npx astro build`。
Expected: 构建失败，报错指向 videos 集合中不存在的引用。改回后 `npx astro build` 成功。

- [ ] **Step 4: Commit**

```powershell
git add -A && git commit -m "feat: 内容模型 schema 与 5.0 打样数据"
```

---

### Task 3: 引用完整性校验脚本（前置任务环检测）

**Files:**
- Create: `src/lib/graph-check.ts`, `tests/graph-check.test.ts`, `scripts/check-refs.ts`

**Interfaces:**
- Consumes: `content/quests/*.yaml`（直接用 `yaml` 包解析，不依赖 Astro 运行时）
- Produces: `findCycle(edges: Array<[string, string]>): string[] | null`（返回环路径或 null）；`npm run check:refs` 命令（有环→exit 1）。`npm run build` 已在 Task 1 接入该命令。

- [ ] **Step 1: 写失败测试**

`tests/graph-check.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { findCycle } from '@/lib/graph-check';

describe('findCycle', () => {
  it('无环图返回 null', () => {
    expect(findCycle([['a', 'b'], ['b', 'c']])).toBeNull();
  });
  it('检出环并返回路径', () => {
    const cycle = findCycle([['a', 'b'], ['b', 'c'], ['c', 'a']]);
    expect(cycle).not.toBeNull();
    expect(new Set(cycle!)).toEqual(new Set(['a', 'b', 'c']));
  });
  it('自环也算环', () => {
    expect(findCycle([['a', 'a']])).toEqual(['a', 'a']);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/graph-check.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 findCycle**

`src/lib/graph-check.ts`：

```ts
/** edges: [from, to]，即 from 依赖 to。返回一条环路径（首尾同点）或 null。 */
export function findCycle(edges: Array<[string, string]>): string[] | null {
  const adj = new Map<string, string[]>();
  for (const [from, to] of edges) {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from)!.push(to);
  }
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];

  function dfs(node: string): string[] | null {
    state.set(node, 'visiting');
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      if (state.get(next) === 'visiting') {
        return [...stack.slice(stack.indexOf(next)), next];
      }
      if (!state.has(next)) {
        const found = dfs(next);
        if (found) return found;
      }
    }
    stack.pop();
    state.set(node, 'done');
    return null;
  }

  for (const node of adj.keys()) {
    if (!state.has(node)) {
      const found = dfs(node);
      if (found) return found;
    }
  }
  return null;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/graph-check.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: 写 check-refs 脚本**

`scripts/check-refs.ts`：

```ts
import { readdirSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse } from 'yaml';
import { findCycle } from '../src/lib/graph-check';

const QUESTS_DIR = 'content/quests';
const edges: Array<[string, string]> = [];
const errors: string[] = [];

for (const file of readdirSync(QUESTS_DIR).filter((f) => f.endsWith('.yaml'))) {
  const id = basename(file, '.yaml');
  const data = parse(readFileSync(join(QUESTS_DIR, file), 'utf8'));
  for (const pre of data.prerequisites ?? []) edges.push([id, String(pre)]);
  if (data.anchor && data.type === 'archon') {
    errors.push(`${id}: archon 任务不允许有 anchor`);
  }
}

const cycle = findCycle(edges);
if (cycle) errors.push(`前置任务存在环: ${cycle.join(' → ')}`);

if (errors.length) {
  console.error('引用校验失败:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('引用校验通过');
```

- [ ] **Step 6: 验证完整构建链**

Run: `npm run build`
Expected: 先输出"引用校验通过"，随后 astro build 成功

- [ ] **Step 7: Commit**

```powershell
git add -A && git commit -m "feat: 前置任务环检测与构建期引用校验"
```

---

### Task 4: 画布布局引擎（纯函数）

**Files:**
- Create: `src/lib/canvas-types.ts`, `src/lib/canvas-layout.ts`, `tests/canvas-layout.test.ts`

**Interfaces:**
- Produces:

```ts
// canvas-types.ts 中的公共类型，后续组件与页面均消费
export interface CharacterRef { id: string; name: string; avatar?: string }
export interface StepView {
  when: 'before' | 'play' | 'after'; label: string; spoiler: boolean;
  video?: { bv: string; title?: string; cover?: string }; image?: string;
}
export interface ForeshadowLink {
  foreshadowId: string; foreshadowTitle: string; role: 'planted' | 'revealed';
  desc: string; spoiler: boolean;
  otherQuests: Array<{ id: string; title: string; version: string }>;
}
export interface CanvasQuestData {
  id: string; type: 'archon' | 'story' | 'world' | 'event';
  title: string; chapter: string; order: number; anchor?: string;
  cover?: string; avatar?: string; duration?: string; note?: string;
  characters: CharacterRef[]; steps: StepView[]; foreshadows: ForeshadowLink[];
}
// canvas-layout.ts
export function layoutVersionCanvas(quests: CanvasQuestData[]):
  { nodes: Array<{ id: string; type: 'archon' | 'branch'; position: { x: number; y: number }; data: CanvasQuestData }>;
    edges: Array<{ id: string; source: string; target: string }> }
```

- 布局规则：archon 按 `order` 升序排在 y=0 主轴，x = 序号×560；非 archon 悬挂在 `anchor`（缺省取 order 小于它的最近 archon，再缺省第一个 archon）下方，y = 340 + 同锚点内序号×150，x = 锚点 x + 40；边 = 主轴相邻 archon 连线 + 锚点→分支连线。

- [ ] **Step 1: 写失败测试**

`tests/canvas-layout.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';

const q = (id: string, type: CanvasQuestData['type'], order: number, anchor?: string): CanvasQuestData =>
  ({ id, type, order, anchor, title: id, chapter: '', characters: [], steps: [], foreshadows: [] });

describe('layoutVersionCanvas', () => {
  it('archon 按 order 从左到右排在主轴 y=0', () => {
    const { nodes } = layoutVersionCanvas([q('a2', 'archon', 200), q('a1', 'archon', 100)]);
    const a1 = nodes.find((n) => n.id === 'a1')!;
    const a2 = nodes.find((n) => n.id === 'a2')!;
    expect(a1.position).toEqual({ x: 0, y: 0 });
    expect(a2.position).toEqual({ x: 560, y: 0 });
  });

  it('主轴相邻 archon 之间有边', () => {
    const { edges } = layoutVersionCanvas([q('a1', 'archon', 100), q('a2', 'archon', 200)]);
    expect(edges).toContainEqual({ id: 'e-a1-a2', source: 'a1', target: 'a2' });
  });

  it('分支任务悬挂在 anchor 下方并按序堆叠', () => {
    const { nodes, edges } = layoutVersionCanvas([
      q('a1', 'archon', 100), q('s1', 'story', 110, 'a1'), q('w1', 'world', 120, 'a1'),
    ]);
    const s1 = nodes.find((n) => n.id === 's1')!;
    const w1 = nodes.find((n) => n.id === 'w1')!;
    expect(s1.position).toEqual({ x: 40, y: 340 });
    expect(w1.position).toEqual({ x: 40, y: 490 });
    expect(s1.type).toBe('branch');
    expect(edges).toContainEqual({ id: 'e-a1-s1', source: 'a1', target: 's1' });
  });

  it('无 anchor 的分支挂到 order 之前最近的 archon', () => {
    const { nodes } = layoutVersionCanvas([
      q('a1', 'archon', 100), q('a2', 'archon', 200), q('s1', 'story', 250),
    ]);
    expect(nodes.find((n) => n.id === 's1')!.position.x).toBe(560 + 40);
  });

  it('完全没有 archon 时分支从 x=40 开始纵向排布', () => {
    const { nodes } = layoutVersionCanvas([q('w1', 'world', 100)]);
    expect(nodes.find((n) => n.id === 'w1')!.position).toEqual({ x: 40, y: 340 });
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/canvas-layout.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现类型与布局**

`src/lib/canvas-types.ts`（内容即 Interfaces 段所示类型定义，逐字落盘）。

`src/lib/canvas-layout.ts`：

```ts
import type { CanvasQuestData } from './canvas-types';

const ARCHON_DX = 560;
const BRANCH_X_OFFSET = 40;
const BRANCH_Y0 = 340;
const BRANCH_DY = 150;

export interface CanvasNode {
  id: string; type: 'archon' | 'branch';
  position: { x: number; y: number }; data: CanvasQuestData;
}
export interface CanvasEdge { id: string; source: string; target: string }

export function layoutVersionCanvas(quests: CanvasQuestData[]): { nodes: CanvasNode[]; edges: CanvasEdge[] } {
  const sorted = [...quests].sort((a, b) => a.order - b.order);
  const archons = sorted.filter((q) => q.type === 'archon');
  const branches = sorted.filter((q) => q.type !== 'archon');

  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];
  const archonX = new Map<string, number>();

  archons.forEach((a, i) => {
    archonX.set(a.id, i * ARCHON_DX);
    nodes.push({ id: a.id, type: 'archon', position: { x: i * ARCHON_DX, y: 0 }, data: a });
    if (i > 0) edges.push({ id: `e-${archons[i - 1].id}-${a.id}`, source: archons[i - 1].id, target: a.id });
  });

  const stackCount = new Map<string, number>(); // 每个锚点已悬挂数量；key '' = 无锚点
  for (const b of branches) {
    let anchorId = b.anchor;
    if (!anchorId || !archonX.has(anchorId)) {
      const before = archons.filter((a) => a.order <= b.order);
      anchorId = (before.at(-1) ?? archons[0])?.id;
    }
    const baseX = anchorId ? archonX.get(anchorId)! : 0;
    const key = anchorId ?? '';
    const idx = stackCount.get(key) ?? 0;
    stackCount.set(key, idx + 1);
    nodes.push({
      id: b.id, type: 'branch',
      position: { x: baseX + BRANCH_X_OFFSET, y: BRANCH_Y0 + idx * BRANCH_DY }, data: b,
    });
    if (anchorId) edges.push({ id: `e-${anchorId}-${b.id}`, source: anchorId, target: b.id });
  }
  return { nodes, edges };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/canvas-layout.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: 版本画布确定性列布局引擎"
```

---

### Task 5: 剧透开关（Context + localStorage）

**Files:**
- Create: `src/components/spoiler.tsx`, `tests/spoiler.test.tsx`

**Interfaces:**
- Produces:

```tsx
export function SpoilerProvider({ children }: { children: ReactNode }): JSX.Element
export function SpoilerToggle(): JSX.Element                 // 「显示剧透内容」开关按钮
export function Spoilered({ spoiler, children }: { spoiler: boolean; children: ReactNode }): JSX.Element
// spoiler=true 且全局关闭时：包一层 .spoiler-blur 并 aria-hidden
export function useSpoiler(): { show: boolean; toggle: () => void }
```

- localStorage key：`showSpoilers`（'1' / '0'，Global Constraints 规定）

- [ ] **Step 1: 写失败测试**

`tests/spoiler.test.tsx`：

```tsx
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpoilerProvider, SpoilerToggle, Spoilered } from '@/components/spoiler';

const App = () => (
  <SpoilerProvider>
    <SpoilerToggle />
    <Spoilered spoiler={true}><span>剧透内容</span></Spoilered>
    <Spoilered spoiler={false}><span>普通内容</span></Spoilered>
  </SpoilerProvider>
);

describe('剧透开关', () => {
  beforeEach(() => localStorage.clear());

  it('默认模糊剧透内容，普通内容不模糊', () => {
    render(<App />);
    expect(screen.getByText('剧透内容').parentElement).toHaveClass('spoiler-blur');
    expect(screen.getByText('普通内容').parentElement).not.toHaveClass('spoiler-blur');
  });

  it('点击开关后取消模糊并写入 localStorage', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByText('剧透内容').parentElement).not.toHaveClass('spoiler-blur');
    expect(localStorage.getItem('showSpoilers')).toBe('1');
  });

  it('localStorage 为 1 时初始即显示', () => {
    localStorage.setItem('showSpoilers', '1');
    render(<App />);
    expect(screen.getByText('剧透内容').parentElement).not.toHaveClass('spoiler-blur');
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/spoiler.test.tsx`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

`src/components/spoiler.tsx`：

```tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const KEY = 'showSpoilers';
const Ctx = createContext<{ show: boolean; toggle: () => void }>({ show: false, toggle: () => {} });

export function SpoilerProvider({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(() =>
    typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1');
  useEffect(() => localStorage.setItem(KEY, show ? '1' : '0'), [show]);
  return <Ctx.Provider value={{ show, toggle: () => setShow((s) => !s) }}>{children}</Ctx.Provider>;
}

export const useSpoiler = () => useContext(Ctx);

export function SpoilerToggle() {
  const { show, toggle } = useSpoiler();
  return (
    <button role="switch" aria-checked={show} onClick={toggle}
      className="title-bar glow-hover rounded px-3 py-1.5 text-sm font-semibold">
      {show ? '☾ 隐藏剧透内容' : '☀ 显示剧透内容'}
    </button>
  );
}

export function Spoilered({ spoiler, children }: { spoiler: boolean; children: ReactNode }) {
  const { show } = useSpoiler();
  const blurred = spoiler && !show;
  return (
    <div className={blurred ? 'spoiler-blur' : ''} aria-hidden={blurred}>
      {children}
    </div>
  );
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/spoiler.test.tsx`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: 剧透模糊开关（localStorage 记忆）"
```

---

### Task 6: 画布节点组件（旅行历程视觉核心）

**Files:**
- Create: `src/components/canvas-nodes.tsx`, `tests/canvas-nodes.test.tsx`

**Interfaces:**
- Consumes: `CanvasQuestData`（Task 4）、`Spoilered`（Task 5）
- Produces:

```tsx
export function ArchonQuestNode({ data }: { data: CanvasQuestData }): JSX.Element
// 大封面卡：封面图 + 金色四角 + 米白标题条 + 章节副标题
export function BranchQuestNode({ data }: { data: CanvasQuestData }): JSX.Element
// 悬挂条：头像(可选) + 米白条 + 章节副标题；world 类型条底色带纹理区分
export const nodeTypes = { archon: ..., branch: ... } // 供 React Flow 注册（含 Handle 包装）
```

- [ ] **Step 1: 写失败测试**

`tests/canvas-nodes.test.tsx`：

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SpoilerProvider } from '@/components/spoiler';
import { ArchonQuestNode, BranchQuestNode } from '@/components/canvas-nodes';
import type { CanvasQuestData } from '@/lib/canvas-types';

const base: CanvasQuestData = {
  id: 'aq-1', type: 'archon', title: '炽烈的还魂之诗', chapter: '第五章·第一幕',
  order: 100, cover: '/covers/quests/aq-1.jpg', duration: '约7小时',
  characters: [], steps: [], foreshadows: [],
};

describe('画布节点', () => {
  it('主线卡渲染标题、章节副标题与封面', () => {
    render(<SpoilerProvider><ArchonQuestNode data={base} /></SpoilerProvider>);
    expect(screen.getByText('炽烈的还魂之诗')).toBeInTheDocument();
    expect(screen.getByText('第五章·第一幕')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', '/covers/quests/aq-1.jpg');
  });

  it('无封面时显示纹样占位（未完待续风格）', () => {
    render(<SpoilerProvider><ArchonQuestNode data={{ ...base, cover: undefined }} /></SpoilerProvider>);
    expect(screen.getByTestId('cover-placeholder')).toBeInTheDocument();
  });

  it('分支条渲染标题与提示语', () => {
    render(<SpoilerProvider>
      <BranchQuestNode data={{ ...base, id: 's1', type: 'story', title: '玛拉之水', chapter: '沉玉之章 第一幕', note: '建议在5.2前做完' }} />
    </SpoilerProvider>);
    expect(screen.getByText('玛拉之水')).toBeInTheDocument();
    expect(screen.getByText('建议在5.2前做完')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/canvas-nodes.test.tsx`
Expected: FAIL

- [ ] **Step 3: 实现节点组件**

`src/components/canvas-nodes.tsx`：

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { CanvasQuestData } from '@/lib/canvas-types';

export function ArchonQuestNode({ data }: { data: CanvasQuestData }) {
  return (
    <div className="card-corners glow-hover w-[480px] cursor-pointer p-2">
      <span className="corner-b" />
      {data.cover ? (
        <img src={data.cover} alt={data.title} className="h-[240px] w-full rounded-sm object-cover" />
      ) : (
        <div data-testid="cover-placeholder"
          className="flex h-[240px] w-full items-center justify-center rounded-sm bg-white/10 text-5xl text-white/25">
          ❖
        </div>
      )}
      <div className="title-bar mt-1 flex items-center justify-between rounded-sm px-3 py-2">
        <span className="font-semibold">{data.title}</span>
        {data.duration && <span className="text-xs text-[#8a7a55]">{data.duration}</span>}
      </div>
      <p className="mt-1 px-1 text-sm text-white/85">{data.chapter}</p>
    </div>
  );
}

export function BranchQuestNode({ data }: { data: CanvasQuestData }) {
  return (
    <div className="glow-hover w-[360px] cursor-pointer">
      <div className={`title-bar flex items-center gap-2 rounded-sm px-3 py-2 ${data.type === 'world' ? 'border-l-[#7aa0d9]' : ''}`}>
        {data.avatar && <img src={data.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />}
        <span className="font-semibold">{data.title}</span>
        {data.duration && <span className="ml-auto text-xs text-[#8a7a55]">{data.duration}</span>}
      </div>
      <p className="mt-1 px-1 text-xs text-white/85">{data.chapter}</p>
      {data.note && <p className="px-1 text-xs text-[--color-gold]">{data.note}</p>}
    </div>
  );
}

/* React Flow 包装：加连接点（隐形，仅供边定位） */
const handleStyle = { opacity: 0 } as const;

function ArchonFlowNode({ data }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <ArchonQuestNode data={data as unknown as CanvasQuestData} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
      <Handle type="source" position={Position.Bottom} id="down" style={handleStyle} />
    </>
  );
}
function BranchFlowNode({ data }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <BranchQuestNode data={data as unknown as CanvasQuestData} />
    </>
  );
}

export const nodeTypes = { archon: ArchonFlowNode, branch: BranchFlowNode };
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/canvas-nodes.test.tsx`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: 旅行历程风格画布节点组件"
```

---

### Task 7: 任务详情面板

**Files:**
- Create: `src/components/quest-panel.tsx`, `tests/quest-panel.test.tsx`

**Interfaces:**
- Consumes: `CanvasQuestData / StepView / ForeshadowLink`（Task 4）、`Spoilered`（Task 5）
- Produces: `QuestPanel({ quest, onClose }: { quest: CanvasQuestData | null; onClose: () => void }): JSX.Element | null` —— 右侧滑出面板：标题/章节/时长/提示、人物头像链接（`/characters/{id}`）、观看顺序步骤（视频卡跳 B 站新窗口）、伏笔条目（链接 `/versions` 内其他任务或 `/connections`）。

- [ ] **Step 1: 写失败测试**

`tests/quest-panel.test.tsx`：

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpoilerProvider } from '@/components/spoiler';
import { QuestPanel } from '@/components/quest-panel';
import type { CanvasQuestData } from '@/lib/canvas-types';

const quest: CanvasQuestData = {
  id: 'aq-1', type: 'archon', title: '炽烈的还魂之诗', chapter: '第五章·第一幕', order: 100,
  duration: '约7小时',
  characters: [{ id: 'mavuika', name: '玛薇卡' }],
  steps: [
    { when: 'before', label: '版本PV', spoiler: false, video: { bv: 'BV1yYWDeVEeZ', title: '「炽烈的还魂之诗」' } },
    { when: 'after', label: 'EP', spoiler: true, video: { bv: 'BV1PgWDe2Eqd' } },
  ],
  foreshadows: [{
    foreshadowId: 'khaenriah-cataclysm', foreshadowTitle: '坎瑞亚大灾变的真相',
    role: 'planted', desc: '深渊活动与灾变关联', spoiler: false,
    otherQuests: [{ id: 'aq-4-2-1', title: '虚空鼓动，劫火高扬', version: '4.2' }],
  }],
};

describe('QuestPanel', () => {
  it('quest 为 null 时不渲染', () => {
    const { container } = render(<SpoilerProvider><QuestPanel quest={null} onClose={() => {}} /></SpoilerProvider>);
    expect(container).toBeEmptyDOMElement();
  });

  it('渲染标题、人物链接与 B 站视频链接', () => {
    render(<SpoilerProvider><QuestPanel quest={quest} onClose={() => {}} /></SpoilerProvider>);
    expect(screen.getByRole('heading', { name: '炽烈的还魂之诗' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /玛薇卡/ })).toHaveAttribute('href', '/characters/mavuika');
    const v = screen.getByRole('link', { name: /版本PV/ });
    expect(v).toHaveAttribute('href', 'https://www.bilibili.com/video/BV1yYWDeVEeZ');
    expect(v).toHaveAttribute('target', '_blank');
  });

  it('渲染伏笔条目与关联任务跳转', () => {
    render(<SpoilerProvider><QuestPanel quest={quest} onClose={() => {}} /></SpoilerProvider>);
    expect(screen.getByText('坎瑞亚大灾变的真相')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /虚空鼓动，劫火高扬/ }))
      .toHaveAttribute('href', '/versions/4.2#aq-4-2-1');
  });

  it('点击关闭按钮触发 onClose', () => {
    const onClose = vi.fn();
    render(<SpoilerProvider><QuestPanel quest={quest} onClose={onClose} /></SpoilerProvider>);
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/quest-panel.test.tsx`
Expected: FAIL

- [ ] **Step 3: 实现面板**

`src/components/quest-panel.tsx`：

```tsx
import type { CanvasQuestData, StepView } from '@/lib/canvas-types';
import { Spoilered } from '@/components/spoiler';

const WHEN_LABEL = { before: '先看', play: '游玩', after: '通关后看' } as const;

function StepCard({ step }: { step: StepView }) {
  const inner = (
    <div className="title-bar flex items-center gap-2 rounded-sm px-3 py-2 text-sm">
      <span className="rounded bg-[--color-gold] px-1.5 py-0.5 text-xs text-white">{WHEN_LABEL[step.when]}</span>
      <span className="font-semibold">{step.label}</span>
      {step.video?.title && <span className="truncate text-xs text-[#8a7a55]">{step.video.title}</span>}
    </div>
  );
  return (
    <Spoilered spoiler={step.spoiler}>
      {step.video ? (
        <a href={`https://www.bilibili.com/video/${step.video.bv}`} target="_blank" rel="noreferrer" className="block glow-hover">
          {inner}
        </a>
      ) : step.image ? (
        <div>{inner}<img src={step.image} alt={step.label} className="mt-1 w-full rounded" /></div>
      ) : inner}
    </Spoilered>
  );
}

export function QuestPanel({ quest, onClose }: { quest: CanvasQuestData | null; onClose: () => void }) {
  if (!quest) return null;
  return (
    <aside className="fixed right-0 top-0 z-30 h-full w-[400px] max-w-full overflow-y-auto bg-[#1d2452]/95 p-5 shadow-2xl backdrop-blur">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[--color-gold]">{quest.title}</h2>
          <p className="mt-1 text-sm text-white/70">{quest.chapter}{quest.duration && ` · ${quest.duration}`}</p>
        </div>
        <button aria-label="关闭" onClick={onClose} className="text-white/60 hover:text-white">✕</button>
      </div>
      {quest.note && <p className="mt-2 text-sm text-[--color-gold]">{quest.note}</p>}

      {quest.characters.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm text-white/60">登场人物</h3>
          <div className="flex flex-wrap gap-2">
            {quest.characters.map((c) => (
              <a key={c.id} href={`/characters/${c.id}`}
                 className="title-bar glow-hover flex items-center gap-1.5 rounded-full px-3 py-1 text-sm">
                {c.avatar && <img src={c.avatar} alt="" className="h-5 w-5 rounded-full" />}{c.name}
              </a>
            ))}
          </div>
        </section>
      )}

      {quest.steps.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm text-white/60">观看顺序</h3>
          <div className="space-y-2">{quest.steps.map((s, i) => <StepCard key={i} step={s} />)}</div>
        </section>
      )}

      {quest.foreshadows.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm text-white/60">伏笔关联</h3>
          {quest.foreshadows.map((f) => (
            <Spoilered key={f.foreshadowId + f.role} spoiler={f.spoiler}>
              <div className="mb-2 rounded bg-white/5 p-3 text-sm">
                <p className="font-semibold text-[--color-gold]">
                  {f.foreshadowTitle}
                  <span className="ml-2 text-xs text-white/60">{f.role === 'planted' ? '于此埋设' : '于此揭示'}</span>
                </p>
                <p className="mt-1 text-white/80">{f.desc}</p>
                {f.otherQuests.map((oq) => (
                  <a key={oq.id} href={`/versions/${oq.version}#${oq.id}`}
                     className="mt-1 block text-xs text-[#9fb4ff] hover:text-white">
                    → {oq.title}（{oq.version}）
                  </a>
                ))}
              </div>
            </Spoilered>
          ))}
        </section>
      )}
    </aside>
  );
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/quest-panel.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: 任务详情侧滑面板（人物/步骤/伏笔跳转）"
```

---

### Task 8: 版本画布岛屿与版本页

**Files:**
- Create: `src/components/VersionCanvas.tsx`, `src/lib/build-canvas-data.ts`, `src/pages/versions/[ver].astro`

**Interfaces:**
- Consumes: Task 4/5/6/7 全部产物 + collections
- Produces:
  - `buildCanvasData(ver: string): Promise<CanvasQuestData[]>`（构建期把 collections 组装为画布数据，含伏笔反查与视频解引用）
  - `VersionCanvas({ quests }: { quests: CanvasQuestData[] })` React 岛屿（含 SpoilerProvider/Toggle/Panel）
  - 路由 `/versions/{ver}`

- [ ] **Step 1: 写构建期数据组装函数**

`src/lib/build-canvas-data.ts`：

```ts
import { getCollection, getEntry } from 'astro:content';
import type { CanvasQuestData, ForeshadowLink, StepView } from './canvas-types';

export async function buildCanvasData(ver: string): Promise<CanvasQuestData[]> {
  const quests = (await getCollection('quests')).filter((q) => q.data.version.id === ver);
  const foreshadows = await getCollection('foreshadows');
  const allQuests = await getCollection('quests');
  const titleOf = (id: string) => allQuests.find((q) => q.id === id);

  return Promise.all(quests.map(async (q) => {
    const characters = await Promise.all(q.data.characters.map(async (ref) => {
      const c = (await getEntry(ref))!;
      return { id: c.id, name: c.data.name, avatar: c.data.avatar };
    }));

    const steps: StepView[] = await Promise.all(q.data.steps.map(async (s) => {
      const video = s.video ? (await getEntry(s.video))! : undefined;
      return {
        when: s.when, label: s.label, spoiler: s.spoiler || (video?.data.spoiler ?? false),
        image: s.image,
        video: video ? { bv: video.data.bv, title: video.data.title, cover: video.data.cover } : undefined,
      };
    }));

    const links: ForeshadowLink[] = [];
    for (const f of foreshadows) {
      for (const [role, list] of [['planted', f.data.plantedAt], ['revealed', f.data.revealedAt]] as const) {
        const here = list.find((p) => p.quest.id === q.id);
        if (!here) continue;
        const others = [...f.data.plantedAt, ...f.data.revealedAt]
          .filter((p) => p.quest.id !== q.id)
          .map((p) => {
            const oq = titleOf(p.quest.id);
            return oq ? { id: oq.id, title: oq.data.title, version: oq.data.version.id } : null;
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
        links.push({
          foreshadowId: f.id, foreshadowTitle: f.data.title, role,
          desc: here.desc, spoiler: here.spoiler, otherQuests: others,
        });
      }
    }

    return {
      id: q.id, type: q.data.type, title: q.data.title, chapter: q.data.chapter,
      order: q.data.order, anchor: q.data.anchor?.id, cover: q.data.cover,
      duration: q.data.duration, note: q.data.note,
      avatar: characters[0]?.avatar,
      characters, steps, foreshadows: links,
    };
  }));
}
```

- [ ] **Step 2: 写画布岛屿组件**

`src/components/VersionCanvas.tsx`：

```tsx
import { useCallback, useState } from 'react';
import { ReactFlow, Background, BackgroundVariant, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { nodeTypes } from '@/components/canvas-nodes';
import { QuestPanel } from '@/components/quest-panel';
import { SpoilerProvider, SpoilerToggle } from '@/components/spoiler';

const edgeStyle = { stroke: 'rgba(255,255,255,.55)', strokeWidth: 1.5 };

export default function VersionCanvas({ quests }: { quests: CanvasQuestData[] }) {
  const { nodes, edges } = layoutVersionCanvas(quests);
  const [selected, setSelected] = useState<CanvasQuestData | null>(null);
  const onNodeClick = useCallback((_: unknown, node: Node) =>
    setSelected(node.data as unknown as CanvasQuestData), []);

  return (
    <SpoilerProvider>
      <div className="absolute left-4 top-4 z-20"><SpoilerToggle /></div>
      <div className="h-[calc(100vh-120px)] w-full">
        <ReactFlow
          nodes={nodes}
          edges={edges.map((e) => ({ ...e, type: 'smoothstep', style: edgeStyle }))}
          nodeTypes={nodeTypes}
          nodesDraggable={false} nodesConnectable={false} elementsSelectable
          fitView minZoom={0.2} maxZoom={1.5}
          onNodeClick={onNodeClick}
          proOptions={{ hideAttribution: false }}
        >
          <Background variant={BackgroundVariant.Dots} color="rgba(255,255,255,.12)" gap={32} />
        </ReactFlow>
      </div>
      <QuestPanel quest={selected} onClose={() => setSelected(null)} />
    </SpoilerProvider>
  );
}
```

- [ ] **Step 3: 写版本页路由**

`src/pages/versions/[ver].astro`：

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';
import VersionCanvas from '@/components/VersionCanvas';
import { buildCanvasData } from '@/lib/build-canvas-data';

export async function getStaticPaths() {
  const versions = await getCollection('versions');
  return versions.map((v) => ({ params: { ver: v.id }, props: { version: v } }));
}
const { version } = Astro.props;
const quests = await buildCanvasData(version.id);
const allVersions = (await getCollection('versions'))
  .sort((a, b) => a.data.releaseDate.valueOf() - b.data.releaseDate.valueOf());
const idx = allVersions.findIndex((v) => v.id === version.id);
const prev = allVersions[idx - 1]; const next = allVersions[idx + 1];
---
<BaseLayout title={`${version.id} ${version.data.name}`}>
  <div class="relative">
    <div class="pointer-events-none absolute inset-x-0 top-2 z-20 flex items-center justify-center gap-6">
      {prev && <a class="pointer-events-auto text-2xl text-white/60 hover:text-[--color-gold]" href={`/versions/${prev.id}`}>❮</a>}
      <div class="title-bar pointer-events-auto rounded px-6 py-2 text-center">
        <span class="font-semibold">{version.id} {version.data.name}</span>
        <span class="ml-2 text-xs text-[#8a7a55]">{version.data.chapter}</span>
      </div>
      {next && <a class="pointer-events-auto text-2xl text-white/60 hover:text-[--color-gold]" href={`/versions/${next.id}`}>❯</a>}
    </div>
    <VersionCanvas client:only="react" quests={quests} />
  </div>
</BaseLayout>
```

（画布依赖浏览器尺寸测量，用 `client:only="react"`；页头版本切换用静态链接实现"◀ 版本页签 ▶"。）

- [ ] **Step 4: 验证构建与人工检查**

Run: `npm run build`
Expected: 构建成功，`dist/versions/5.0/index.html` 存在。
Run: `npm run dev` 后浏览器打开 `http://localhost:4321/versions/5.0`
Expected: 星空底上主线大卡在主轴、传说/世界任务悬挂在下方、连线可见；点卡片弹出右侧面板；剧透开关生效。与游戏截图并排比对视觉（spec §8）。

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: 版本画布岛屿与 /versions/{ver} 页面"
```

---

### Task 9: 剧情总览页（/timeline）

**Files:**
- Create: `src/pages/timeline.astro`, `src/components/VideoCard.astro`

**Interfaces:**
- Consumes: collections `versions/videos`
- Produces: `/timeline` 页面；`VideoCard.astro`（props: `{ bv: string; title?: string; cover?: string; label: string }`，封面卡跳 B 站，后续页面复用）

- [ ] **Step 1: 写 VideoCard 组件**

`src/components/VideoCard.astro`：

```astro
---
interface Props { bv: string; title?: string; cover?: string; label: string }
const { bv, title, cover, label } = Astro.props;
---
<a href={`https://www.bilibili.com/video/${bv}`} target="_blank" rel="noreferrer"
   class="card-corners glow-hover block w-56 shrink-0 p-1.5">
  <span class="corner-b"></span>
  {cover
    ? <img src={cover} alt={title ?? label} class="h-32 w-full rounded-sm object-cover" loading="lazy" />
    : <div class="flex h-32 w-full items-center justify-center rounded-sm bg-white/10 text-3xl text-white/25">▶</div>}
  <div class="title-bar mt-1 rounded-sm px-2 py-1.5 text-xs">
    <span class="rounded bg-[--color-gold] px-1 py-0.5 text-[10px] text-white">{label}</span>
    <span class="ml-1 font-semibold">{title ?? bv}</span>
  </div>
</a>
```

- [ ] **Step 2: 写 timeline 页**

`src/pages/timeline.astro`：

```astro
---
import { getCollection, getEntry } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';
import VideoCard from '@/components/VideoCard.astro';

const versions = (await getCollection('versions'))
  .sort((a, b) => a.data.releaseDate.valueOf() - b.data.releaseDate.valueOf());

const withVideos = await Promise.all(versions.map(async (v) => ({
  v,
  pv: await Promise.all(v.data.pv.map(async (r) => (await getEntry(r))!)),
  demos: await Promise.all(v.data.characterDemos.map(async (r) => (await getEntry(r))!)),
})));
---
<BaseLayout title="剧情总览">
  <div class="mx-auto max-w-5xl px-6 py-10">
    <h1 class="text-3xl font-semibold text-[--color-gold]">剧情总览</h1>
    <div class="mt-8 border-l border-white/25 pl-8">
      {withVideos.map(({ v, pv, demos }) => (
        <section class="relative mb-12">
          <span class="absolute -left-[41px] top-2 h-2.5 w-2.5 rotate-45 bg-[--color-gold]"></span>
          <a href={`/versions/${v.id}`} class="title-bar glow-hover inline-block rounded px-4 py-2">
            <span class="text-lg font-semibold">{v.id} {v.data.name}</span>
            <span class="ml-2 text-xs text-[#8a7a55]">{v.data.chapter} · {v.data.releaseDate.toISOString().slice(0, 10)}</span>
          </a>
          {(pv.length > 0 || demos.length > 0) && (
            <div class="mt-3 flex gap-3 overflow-x-auto pb-2">
              {pv.map((video) => <VideoCard bv={video.data.bv} title={video.data.title} cover={video.data.cover} label="版本PV" />)}
              {demos.map((video) => <VideoCard bv={video.data.bv} title={video.data.title} cover={video.data.cover} label="角色演示" />)}
            </div>
          )}
        </section>
      ))}
    </div>
  </div>
</BaseLayout>
```

- [ ] **Step 3: 验证**

Run: `npm run build`
Expected: 构建成功，`dist/timeline/index.html` 含 "5.0 炽烈的还魂之诗"、"版本PV"、"角色演示" 字样（用编辑器打开确认）。

- [ ] **Step 4: Commit**

```powershell
git add -A && git commit -m "feat: 剧情总览编年轴页（版本PV/角色演示入口）"
```

---

### Task 10: 人物页（/characters/{slug}）

**Files:**
- Create: `src/pages/characters/[slug].astro`

**Interfaces:**
- Consumes: collections `characters/quests/foreshadows`、`VideoCard.astro`
- Produces: 人物页：简介、按版本时间序的出场任务列表（链到 `/versions/{ver}#{questId}`）、涉及伏笔、相关视频（该人物出场任务的 steps 中 charDemo/storyPV + fanworks）

- [ ] **Step 1: 写人物页**

`src/pages/characters/[slug].astro`：

```astro
---
import { getCollection, getEntry } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';
import VideoCard from '@/components/VideoCard.astro';

export async function getStaticPaths() {
  return (await getCollection('characters')).map((c) => ({ params: { slug: c.id }, props: { character: c } }));
}
const { character } = Astro.props;

const versions = await getCollection('versions');
const verDate = (id: string) => versions.find((v) => v.id === id)!.data.releaseDate.valueOf();

const quests = (await getCollection('quests'))
  .filter((q) => q.data.characters.some((r) => r.id === character.id))
  .sort((a, b) => verDate(a.data.version.id) - verDate(b.data.version.id) || a.data.order - b.data.order);

const foreshadows = (await getCollection('foreshadows'))
  .filter((f) => f.data.characters.some((r) => r.id === character.id));

const videoRefs = quests.flatMap((q) => [...q.data.steps.map((s) => s.video).filter(Boolean), ...q.data.fanworks]);
const videos = await Promise.all(videoRefs.map(async (r) => (await getEntry(r!))!));
---
<BaseLayout title={character.data.name}>
  <div class="mx-auto max-w-4xl px-6 py-10">
    <div class="flex items-center gap-4">
      {character.data.avatar && <img src={character.data.avatar} alt={character.data.name} class="h-16 w-16 rounded-full" />}
      <div>
        <h1 class="text-3xl font-semibold text-[--color-gold]">{character.data.name}</h1>
        {character.data.bio && <p class="mt-1 text-white/80">{character.data.bio}</p>}
      </div>
    </div>

    <h2 class="mt-10 mb-3 text-lg text-white/70">出场任务（按剧情时间序）</h2>
    <div class="space-y-2">
      {quests.map((q) => (
        <a href={`/versions/${q.data.version.id}#${q.id}`} class="title-bar glow-hover block rounded px-4 py-2">
          <span class="font-semibold">{q.data.title}</span>
          <span class="ml-2 text-xs text-[#8a7a55]">{q.data.chapter} · {q.data.version.id}</span>
        </a>
      ))}
    </div>

    {foreshadows.length > 0 && <>
      <h2 class="mt-10 mb-3 text-lg text-white/70">相关伏笔</h2>
      <div class="space-y-2">
        {foreshadows.map((f) => (
          <a href="/connections" class="title-bar glow-hover block rounded px-4 py-2 font-semibold">{f.data.title}</a>
        ))}
      </div>
    </>}

    {videos.length > 0 && <>
      <h2 class="mt-10 mb-3 text-lg text-white/70">相关视频</h2>
      <div class="flex flex-wrap gap-3">
        {videos.map((v) => <VideoCard bv={v.data.bv} title={v.data.title} cover={v.data.cover}
          label={{ versionPV: '版本PV', charDemo: '角色演示', storyPV: '剧情PV', ep: 'EP', short: '短片', fanwork: '二创' }[v.data.type]} />)}
      </div>
    </>}
  </div>
</BaseLayout>
```

- [ ] **Step 2: 验证**

Run: `npm run build`
Expected: `dist/characters/mavuika/index.html` 与 `dist/characters/mualani/index.html` 存在；mualani 页含"玛拉之水"与角色演示卡。

- [ ] **Step 3: Commit**

```powershell
git add -A && git commit -m "feat: 人物页（出场任务/伏笔/相关视频）"
```

---

### Task 11: 关联网络页（/connections，Cytoscape）

**Files:**
- Create: `src/components/ConnectionsGraph.tsx`, `src/lib/build-graph-elements.ts`, `src/pages/connections.astro`, `tests/build-graph-elements.test.ts`

**Interfaces:**
- Produces:

```ts
// build-graph-elements.ts — 纯函数便于测试
export interface GraphInput {
  characters: Array<{ id: string; name: string }>;
  foreshadows: Array<{ id: string; title: string; questIds: string[]; characterIds: string[] }>;
  quests: Array<{ id: string; title: string; version: string }>;
}
export function buildGraphElements(input: GraphInput): cytoscape.ElementDefinition[]
// 节点: character(href /characters/{id}) / foreshadow(href /connections) / quest(href /versions/{ver}#{id})
// 边: foreshadow—quest, foreshadow—character
```

- [ ] **Step 1: 写失败测试**

`tests/build-graph-elements.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { buildGraphElements } from '@/lib/build-graph-elements';

const input = {
  characters: [{ id: 'mavuika', name: '玛薇卡' }],
  quests: [{ id: 'aq-5-0-1', title: '炽烈的还魂之诗', version: '5.0' }],
  foreshadows: [{ id: 'f1', title: '灾变真相', questIds: ['aq-5-0-1'], characterIds: ['mavuika'] }],
};

describe('buildGraphElements', () => {
  it('生成三类节点且带跳转 href', () => {
    const els = buildGraphElements(input);
    const ids = els.filter((e) => !('source' in e.data)).map((e) => e.data.id);
    expect(ids).toEqual(expect.arrayContaining(['c-mavuika', 'q-aq-5-0-1', 'f-f1']));
    const quest = els.find((e) => e.data.id === 'q-aq-5-0-1')!;
    expect(quest.data.href).toBe('/versions/5.0#aq-5-0-1');
  });
  it('伏笔连向其任务与人物', () => {
    const edges = buildGraphElements(input).filter((e) => 'source' in e.data);
    expect(edges).toHaveLength(2);
    expect(edges.map((e) => `${e.data.source}->${e.data.target}`))
      .toEqual(expect.arrayContaining(['f-f1->q-aq-5-0-1', 'f-f1->c-mavuika']));
  });
  it('引用不存在的任务时跳过该边而不崩溃', () => {
    const els = buildGraphElements({ ...input, quests: [] });
    expect(els.filter((e) => 'source' in e.data)).toHaveLength(1);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/build-graph-elements.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现纯函数**

`src/lib/build-graph-elements.ts`：

```ts
import type { ElementDefinition } from 'cytoscape';

export interface GraphInput {
  characters: Array<{ id: string; name: string }>;
  foreshadows: Array<{ id: string; title: string; questIds: string[]; characterIds: string[] }>;
  quests: Array<{ id: string; title: string; version: string }>;
}

export function buildGraphElements(input: GraphInput): ElementDefinition[] {
  const els: ElementDefinition[] = [];
  const questSet = new Set(input.quests.map((q) => q.id));
  const charSet = new Set(input.characters.map((c) => c.id));

  for (const c of input.characters)
    els.push({ data: { id: `c-${c.id}`, label: c.name, kind: 'character', href: `/characters/${c.id}` } });
  for (const q of input.quests)
    els.push({ data: { id: `q-${q.id}`, label: q.title, kind: 'quest', href: `/versions/${q.version}#${q.id}` } });
  for (const f of input.foreshadows) {
    els.push({ data: { id: `f-${f.id}`, label: f.title, kind: 'foreshadow', href: '/connections' } });
    for (const qid of f.questIds) if (questSet.has(qid))
      els.push({ data: { id: `e-${f.id}-${qid}`, source: `f-${f.id}`, target: `q-${qid}` } });
    for (const cid of f.characterIds) if (charSet.has(cid))
      els.push({ data: { id: `e-${f.id}-${cid}`, source: `f-${f.id}`, target: `c-${cid}` } });
  }
  return els;
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/build-graph-elements.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: 写 Cytoscape 岛屿与页面**

`src/components/ConnectionsGraph.tsx`：

```tsx
import { useEffect, useRef } from 'react';
import cytoscape, { type ElementDefinition } from 'cytoscape';

const COLORS = { character: '#d9b96a', quest: '#7aa0d9', foreshadow: '#d97a7a' } as const;

export default function ConnectionsGraph({ elements }: { elements: ElementDefinition[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cy = cytoscape({
      container: ref.current,
      elements,
      style: [
        { selector: 'node', style: {
          label: 'data(label)', color: '#fff', 'font-size': 12, 'text-valign': 'bottom', 'text-margin-y': 6,
          width: 28, height: 28, 'background-color': (el: any) => COLORS[el.data('kind') as keyof typeof COLORS],
        } },
        { selector: 'edge', style: { width: 1.5, 'line-color': 'rgba(255,255,255,.35)', 'curve-style': 'bezier' } },
      ],
      layout: { name: 'cose', animate: false },
    });
    cy.on('tap', 'node', (e) => { window.location.href = e.target.data('href'); });
    return () => cy.destroy();
  }, [elements]);
  return <div ref={ref} className="h-[calc(100vh-160px)] w-full" />;
}
```

`src/pages/connections.astro`：

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';
import ConnectionsGraph from '@/components/ConnectionsGraph';
import { buildGraphElements } from '@/lib/build-graph-elements';

const elements = buildGraphElements({
  characters: (await getCollection('characters')).map((c) => ({ id: c.id, name: c.data.name })),
  quests: (await getCollection('quests')).map((q) => ({ id: q.id, title: q.data.title, version: q.data.version.id })),
  foreshadows: (await getCollection('foreshadows')).map((f) => ({
    id: f.id, title: f.data.title,
    questIds: [...f.data.plantedAt, ...f.data.revealedAt].map((p) => p.quest.id),
    characterIds: f.data.characters.map((c) => c.id),
  })),
});
---
<BaseLayout title="关联网络">
  <div class="px-6 pt-6">
    <h1 class="text-2xl font-semibold text-[--color-gold]">人物 · 任务 · 伏笔 关联网络</h1>
    <p class="mt-1 text-sm text-white/60">金色=人物 · 蓝色=任务 · 红色=伏笔，点击节点跳转</p>
  </div>
  <ConnectionsGraph client:only="react" elements={elements} />
</BaseLayout>
```

- [ ] **Step 6: 验证**

Run: `npm run build` 后 `npm run dev`，打开 `/connections`
Expected: 力导向图渲染三色节点，点击任务节点跳到版本页。

- [ ] **Step 7: Commit**

```powershell
git add -A && git commit -m "feat: 人物-任务-伏笔关联网络页"
```

---

### Task 12: PV库、二创精选、萌新指南页

**Files:**
- Create: `src/pages/videos.astro`, `src/pages/fanworks.astro`, `src/pages/guide.astro`

**Interfaces:**
- Consumes: collections `videos/quests/pages`、`VideoCard.astro`

- [ ] **Step 1: 写 PV 库页**

`src/pages/videos.astro`：

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';
import VideoCard from '@/components/VideoCard.astro';

const groups: Array<[string, string]> = [
  ['versionPV', '版本PV'], ['charDemo', '角色演示'], ['storyPV', '剧情PV'], ['ep', 'EP'], ['short', '短片'],
];
const videos = await getCollection('videos');
---
<BaseLayout title="PV库">
  <div class="mx-auto max-w-5xl px-6 py-10">
    <h1 class="text-3xl font-semibold text-[--color-gold]">PV 库</h1>
    {groups.map(([type, label]) => {
      const list = videos.filter((v) => v.data.type === type);
      return list.length > 0 && (
        <section class="mt-8">
          <h2 class="mb-3 text-lg text-white/70">{label}</h2>
          <div class="flex flex-wrap gap-3">
            {list.map((v) => <VideoCard bv={v.data.bv} title={v.data.title} cover={v.data.cover} label={label} />)}
          </div>
        </section>
      );
    })}
  </div>
</BaseLayout>
```

- [ ] **Step 2: 写二创精选页**

`src/pages/fanworks.astro`：

```astro
---
import { getCollection } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';
import VideoCard from '@/components/VideoCard.astro';

const fanworks = (await getCollection('videos')).filter((v) => v.data.type === 'fanwork');
---
<BaseLayout title="二创精选">
  <div class="mx-auto max-w-5xl px-6 py-10">
    <h1 class="text-3xl font-semibold text-[--color-gold]">二创精选</h1>
    <p class="mt-1 text-sm text-white/60">人工精选的高人气二创，观看前请先完成对应任务（可能含剧透）。</p>
    <div class="mt-8 space-y-6">
      {fanworks.map((v) => (
        <div class="flex flex-wrap items-start gap-4">
          <VideoCard bv={v.data.bv} title={v.data.title} cover={v.data.cover} label="二创" />
          {v.data.note && <p class="max-w-md text-sm text-white/80">{v.data.note}</p>}
        </div>
      ))}
    </div>
  </div>
</BaseLayout>
```

- [ ] **Step 3: 写指南页（渲染 markdown collection）**

`src/pages/guide.astro`：

```astro
---
import { getEntry, render } from 'astro:content';
import BaseLayout from '@/layouts/BaseLayout.astro';

const entry = (await getEntry('pages', 'guide'))!;
const { Content } = await render(entry);
---
<BaseLayout title={entry.data.title}>
  <article class="prose prose-invert mx-auto max-w-3xl px-6 py-10">
    <h1 class="text-[--color-gold]">{entry.data.title}</h1>
    <Content />
  </article>
</BaseLayout>
```

（`prose` 类需要 typography 插件：`npm install -D @tailwindcss/typography`，并在 `global.css` 加 `@plugin "@tailwindcss/typography";`。）

- [ ] **Step 4: 验证**

Run: `npm run build`
Expected: `dist/videos/index.html`、`dist/fanworks/index.html`、`dist/guide/index.html` 均生成且含对应标题。

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: PV库/二创精选/萌新指南页"
```

---

### Task 13: extract-quests 骨架提取脚本

**Files:**
- Create: `src/lib/extract-quests-core.ts`, `scripts/extract-quests.ts`, `tests/extract-quests.test.ts`, `tests/fixtures/agd/ExcelBinOutput/ChapterExcelConfigData.json`, `tests/fixtures/agd/ExcelBinOutput/MainQuestExcelConfigData.json`, `tests/fixtures/agd/TextMap/TextMapCHS.json`

**Interfaces:**
- Produces:

```ts
export interface QuestDraft {
  id: string; type: 'archon' | 'story' | 'world';
  title: string; chapter: string; order: number;
}
export function extractQuestDrafts(agd: {
  chapters: any[]; mainQuests: any[]; textMap: Record<string, string>;
}): { drafts: QuestDraft[]; warnings: string[] }
```

- CLI：`npm run extract`，读取环境变量 `AGD_PATH`（AnimeGameData 本地浅克隆路径），输出草稿到 `content/quests/_drafts/{id}.yaml`（glob pattern `*.yaml` 不递归子目录，草稿不会进构建）；`content/quests/` 已存在同名文件时跳过。
- 防御（spec §8）：关键字段（`titleTextMapHash`/`chapterId`/`questType`）缺失时记入 warnings 并跳过该条，不崩溃。

- [ ] **Step 1: 写 fixtures**

`tests/fixtures/agd/ExcelBinOutput/ChapterExcelConfigData.json`：

```json
[
  { "id": 1001, "chapterNumTextMapHash": 111, "chapterTitleTextMapHash": 112, "questType": "AQ", "beginQuestId": 50001 },
  { "id": 2001, "chapterNumTextMapHash": 211, "chapterTitleTextMapHash": 212, "questType": "LQ", "beginQuestId": 60001 },
  { "id": 3001, "chapterNumTextMapHash": 311, "chapterTitleTextMapHash": 312, "questType": "EQ", "beginQuestId": 70001 },
  { "id": 4001, "questType": "AQ" }
]
```

`tests/fixtures/agd/ExcelBinOutput/MainQuestExcelConfigData.json`：

```json
[
  { "id": 50001, "chapterId": 1001, "titleTextMapHash": 113, "XKCDRANDOM": 7 },
  { "id": 60001, "chapterId": 2001, "titleTextMapHash": 213 },
  { "id": 60002, "chapterId": 2001 },
  { "id": 70001, "chapterId": 3001, "titleTextMapHash": 313 }
]
```

`tests/fixtures/agd/TextMap/TextMapCHS.json`：

```json
{
  "111": "第五章", "112": "第一幕", "113": "炽烈的还魂之诗",
  "211": "沉玉之章", "212": "第一幕", "213": "玛拉之水",
  "311": "活动", "312": "活动章", "313": "某活动任务"
}
```

- [ ] **Step 2: 写失败测试**

`tests/extract-quests.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { extractQuestDrafts } from '@/lib/extract-quests-core';

const fx = (p: string) => JSON.parse(readFileSync(`tests/fixtures/agd/${p}`, 'utf8'));
const agd = {
  chapters: fx('ExcelBinOutput/ChapterExcelConfigData.json'),
  mainQuests: fx('ExcelBinOutput/MainQuestExcelConfigData.json'),
  textMap: fx('TextMap/TextMapCHS.json'),
};

describe('extractQuestDrafts', () => {
  it('AQ→archon、LQ→story，标题与章节从 TextMap 解析', () => {
    const { drafts } = extractQuestDrafts(agd);
    const aq = drafts.find((d) => d.id === 'aq-50001')!;
    expect(aq).toMatchObject({ type: 'archon', title: '炽烈的还魂之诗', chapter: '第五章·第一幕', order: 50001 });
    const lq = drafts.find((d) => d.id === 'lq-60001')!;
    expect(lq).toMatchObject({ type: 'story', title: '玛拉之水', chapter: '沉玉之章·第一幕' });
  });

  it('EQ 章节被跳过', () => {
    const { drafts } = extractQuestDrafts(agd);
    expect(drafts.find((d) => d.order === 70001)).toBeUndefined();
  });

  it('缺 titleTextMapHash 的任务与缺字段的章节进 warnings 且不崩溃', () => {
    const { drafts, warnings } = extractQuestDrafts(agd);
    expect(drafts.find((d) => d.order === 60002)).toBeUndefined();
    expect(warnings.some((w) => w.includes('60002'))).toBe(true);
    expect(warnings.some((w) => w.includes('4001'))).toBe(true);
  });
});
```

- [ ] **Step 3: 运行测试确认失败**

Run: `npx vitest run tests/extract-quests.test.ts`
Expected: FAIL

- [ ] **Step 4: 实现核心函数**

`src/lib/extract-quests-core.ts`：

```ts
export interface QuestDraft {
  id: string; type: 'archon' | 'story' | 'world';
  title: string; chapter: string; order: number;
}

const TYPE_MAP: Record<string, { type: QuestDraft['type']; prefix: string }> = {
  AQ: { type: 'archon', prefix: 'aq' },
  LQ: { type: 'story', prefix: 'lq' },
  WQ: { type: 'world', prefix: 'wq' },
};

export function extractQuestDrafts(agd: {
  chapters: any[]; mainQuests: any[]; textMap: Record<string, string>;
}): { drafts: QuestDraft[]; warnings: string[] } {
  const drafts: QuestDraft[] = [];
  const warnings: string[] = [];
  const tm = (hash: unknown) => agd.textMap[String(hash)] ?? '';

  for (const ch of agd.chapters) {
    const mapped = TYPE_MAP[ch.questType];
    if (!mapped) continue; // EQ/未知类型跳过
    if (ch.chapterNumTextMapHash == null || ch.chapterTitleTextMapHash == null) {
      warnings.push(`chapter ${ch.id}: 缺少章节标题字段（可能被混淆），已跳过`);
      continue;
    }
    const chapterLabel = [tm(ch.chapterNumTextMapHash), tm(ch.chapterTitleTextMapHash)]
      .filter(Boolean).join('·');

    for (const mq of agd.mainQuests.filter((m: any) => m.chapterId === ch.id)) {
      if (mq.titleTextMapHash == null || !tm(mq.titleTextMapHash)) {
        warnings.push(`mainQuest ${mq.id}: 缺少标题（字段混淆或 TextMap 缺失），已跳过`);
        continue;
      }
      drafts.push({
        id: `${mapped.prefix}-${mq.id}`, type: mapped.type,
        title: tm(mq.titleTextMapHash), chapter: chapterLabel, order: mq.id,
      });
    }
  }
  return { drafts, warnings };
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npx vitest run tests/extract-quests.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 6: 写 CLI 脚本**

`scripts/extract-quests.ts`：

```ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { extractQuestDrafts } from '../src/lib/extract-quests-core';

const AGD = process.env.AGD_PATH;
if (!AGD || !existsSync(AGD)) {
  console.error('请设置 AGD_PATH 环境变量指向 AnimeGameData 本地克隆目录');
  console.error('浅克隆: git clone --depth 1 https://github.com/DimbreathBot/AnimeGameData');
  process.exit(1);
}

const read = (p: string) => JSON.parse(readFileSync(join(AGD, p), 'utf8'));
const { drafts, warnings } = extractQuestDrafts({
  chapters: read('ExcelBinOutput/ChapterExcelConfigData.json'),
  mainQuests: read('ExcelBinOutput/MainQuestExcelConfigData.json'),
  textMap: read('TextMap/TextMapCHS.json'),
});

const OUT = 'content/quests/_drafts';
mkdirSync(OUT, { recursive: true });
let written = 0, skipped = 0;
for (const d of drafts) {
  if (existsSync(join('content/quests', `${d.id}.yaml`))) { skipped++; continue; }
  writeFileSync(join(OUT, `${d.id}.yaml`), stringify({
    type: d.type, title: d.title, chapter: d.chapter,
    version: 'FILLME', region: 'FILLME', order: d.order,
  }));
  written++;
}
console.log(`草稿 ${written} 个 → ${OUT}（已有正式文件跳过 ${skipped} 个）`);
if (warnings.length) {
  console.warn(`警告 ${warnings.length} 条:\n` + warnings.map((w) => `  - ${w}`).join('\n'));
}
console.log('人工流程：校对草稿 → 填 version/region/anchor/steps → 移入 content/quests/');
```

- [ ] **Step 7: 验证 CLI（用 fixtures 冒烟）**

Run: `$env:AGD_PATH='tests/fixtures/agd'; npx tsx scripts/extract-quests.ts`
Expected: 输出"草稿 2 个"与 2 条警告；`content/quests/_drafts/aq-50001.yaml` 存在且 version 为 FILLME。验证后删除 `content/quests/_drafts/`（fixtures 产物不入库）。

- [ ] **Step 8: Commit**

```powershell
git add -A && git commit -m "feat: AnimeGameData 任务骨架提取脚本"
```

---

### Task 14: fetch-bili 视频元数据脚本

**Files:**
- Create: `src/lib/fetch-bili-core.ts`, `scripts/fetch-bili.ts`, `tests/fetch-bili.test.ts`

**Interfaces:**
- Produces:

```ts
export interface BiliDeps {
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}
export async function fetchVideoMeta(bv: string, deps: BiliDeps):
  Promise<{ title: string; pic: string }>
// 调 https://api.bilibili.com/x/web-interface/view?bvid={bv}
// 带 UA + Referer 头；code 为 -412/-352 时指数退避重试（2s/4s/8s，最多3次后抛错）
```

- CLI：`npm run fetch-bili` 扫描 `content/videos/*.yaml`，对缺 `title` 或封面文件不存在的条目抓取元数据、下载封面到 `public/covers/videos/{id}.jpg`、把 `title` 与 `cover` 写回 YAML；条目间 sleep 1000ms；单条失败打警告保留原值继续（spec §8"失败保留旧快照"）。

- [ ] **Step 1: 写失败测试**

`tests/fetch-bili.test.ts`：

```ts
import { describe, it, expect, vi } from 'vitest';
import { fetchVideoMeta } from '@/lib/fetch-bili-core';

const ok = { code: 0, data: { title: '「炽烈的还魂之诗」', pic: 'https://i0.hdslb.com/x.jpg' } };
const risky = { code: -412, message: '请求被拦截' };
const resp = (body: unknown) => ({ ok: true, json: async () => body }) as Response;

describe('fetchVideoMeta', () => {
  it('成功返回 title 与 pic，并带 UA/Referer 头', async () => {
    const fetchImpl = vi.fn(async () => resp(ok));
    const meta = await fetchVideoMeta('BV1yYWDeVEeZ', { fetchImpl, sleep: async () => {} });
    expect(meta).toEqual({ title: '「炽烈的还魂之诗」', pic: 'https://i0.hdslb.com/x.jpg' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('bvid=BV1yYWDeVEeZ');
    expect((init.headers as Record<string, string>)['Referer']).toBe('https://www.bilibili.com/');
    expect((init.headers as Record<string, string>)['User-Agent']).toMatch(/Mozilla/);
  });

  it('-412 风控时指数退避重试后成功', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(resp(risky))
      .mockResolvedValueOnce(resp(risky))
      .mockResolvedValueOnce(resp(ok));
    const delays: number[] = [];
    const meta = await fetchVideoMeta('BV1x', { fetchImpl, sleep: async (ms) => { delays.push(ms); } });
    expect(meta.title).toBe('「炽烈的还魂之诗」');
    expect(delays).toEqual([2000, 4000]);
  });

  it('重试3次仍风控则抛错', async () => {
    const fetchImpl = vi.fn(async () => resp(risky));
    await expect(fetchVideoMeta('BV1x', { fetchImpl, sleep: async () => {} }))
      .rejects.toThrow(/-412/);
    expect(fetchImpl).toHaveBeenCalledTimes(4); // 首次 + 3次重试
  });

  it('其他错误码直接抛错不重试', async () => {
    const fetchImpl = vi.fn(async () => resp({ code: -404, message: '啥都木有' }));
    await expect(fetchVideoMeta('BV1x', { fetchImpl, sleep: async () => {} })).rejects.toThrow(/-404/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/fetch-bili.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现核心函数**

`src/lib/fetch-bili-core.ts`：

```ts
export interface BiliDeps {
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Referer': 'https://www.bilibili.com/',
};
const RISK_CODES = new Set([-412, -352]);

export async function fetchVideoMeta(bv: string, deps: BiliDeps): Promise<{ title: string; pic: string }> {
  for (let attempt = 0; ; attempt++) {
    const res = await deps.fetchImpl(
      `https://api.bilibili.com/x/web-interface/view?bvid=${bv}`, { headers: HEADERS });
    const body = (await res.json()) as { code: number; message?: string; data?: { title: string; pic: string } };
    if (body.code === 0 && body.data) return { title: body.data.title, pic: body.data.pic };
    if (RISK_CODES.has(body.code) && attempt < 3) {
      await deps.sleep(2000 * 2 ** attempt);
      continue;
    }
    throw new Error(`B站API错误 code=${body.code} (${body.message ?? ''}) bv=${bv}`);
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/fetch-bili.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: 写 CLI 脚本**

`scripts/fetch-bili.ts`：

```ts
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse, stringify } from 'yaml';
import { fetchVideoMeta } from '../src/lib/fetch-bili-core';

const DIR = 'content/videos';
const COVER_DIR = 'public/covers/videos';
mkdirSync(COVER_DIR, { recursive: true });
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

for (const file of readdirSync(DIR).filter((f) => f.endsWith('.yaml'))) {
  const id = basename(file, '.yaml');
  const path = join(DIR, file);
  const data = parse(readFileSync(path, 'utf8'));
  const coverPath = join(COVER_DIR, `${id}.jpg`);
  if (data.title && existsSync(coverPath)) continue;

  try {
    const meta = await fetchVideoMeta(data.bv, { fetchImpl: fetch, sleep });
    const img = await fetch(meta.pic, { headers: { Referer: 'https://www.bilibili.com/' } });
    writeFileSync(coverPath, Buffer.from(await img.arrayBuffer()));
    data.title = meta.title;
    data.cover = `/covers/videos/${id}.jpg`;
    writeFileSync(path, stringify(data));
    console.log(`✓ ${id}: ${meta.title}`);
  } catch (e) {
    console.warn(`✗ ${id}: ${(e as Error).message}（保留旧数据继续）`);
  }
  await sleep(1000);
}
console.log('完成');
```

- [ ] **Step 6: 冒烟验证（真实网络，可选）**

Run: `npm run fetch-bili`
Expected: 打样的 3 个视频要么成功写入 title/cover，要么打出风控警告但脚本正常结束。若 BV 号已失效（打样数据为示意），把 YAML 中 bv 替换为 B 站任一真实存在的视频 BV 号再验证脚本行为，随后恢复。

- [ ] **Step 7: Commit**

```powershell
git add -A && git commit -m "feat: B站视频元数据抓取脚本（风控退避）"
```

---

### Task 15: 中文搜索页与部署配置

**Files:**
- Create: `src/pages/search.astro`, `.github/workflows/deploy.yml`
- Modify: `astro.config.mjs`（确认 pagefind 集成已在 Task 1 加入）

**Interfaces:**
- Produces: `/search` 页（Pagefind UI）；push main 自动构建部署到 Cloudflare Pages 的 workflow

- [ ] **Step 1: 写搜索页**

`src/pages/search.astro`：

```astro
---
import BaseLayout from '@/layouts/BaseLayout.astro';
import Search from 'astro-pagefind/components/Search';
---
<BaseLayout title="搜索">
  <div class="mx-auto max-w-3xl px-6 py-10">
    <h1 class="mb-6 text-3xl font-semibold text-[--color-gold]">全站搜索</h1>
    <Search id="search" className="pagefind-ui" uiOptions={{ showImages: false, translations: { placeholder: '搜索任务 / 人物 / 伏笔…' } }} />
  </div>
</BaseLayout>
<style is:global>
  .pagefind-ui { --pagefind-ui-primary: #d9b96a; --pagefind-ui-text: #fff; --pagefind-ui-background: rgba(255,255,255,.08); }
</style>
```

- [ ] **Step 2: 验证搜索（Pagefind 只在 build 产物上工作）**

Run: `npm run build && npm run preview`，打开 `http://localhost:4321/search`，搜索"玛拉"
Expected: 命中"玛拉之水"相关页面（中文分词生效）。

- [ ] **Step 3: 写部署 workflow**

`.github/workflows/deploy.yml`：

```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm test
      - run: npm run build
      - name: Deploy to Cloudflare Pages
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=genshin-story-map
```

（需要用户在 GitHub 仓库配置 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets，并在 Cloudflare 创建 Pages 项目 `genshin-story-map`；本步骤只提交文件，实际部署留待用户接好 secrets 后验证。）

- [ ] **Step 4: 全量回归**

Run: `npm test && npm run build`
Expected: 全部测试通过；构建成功且 dist 下 index/timeline/versions/characters/connections/videos/fanworks/guide/search 页面齐全。

- [ ] **Step 5: Commit**

```powershell
git add -A && git commit -m "feat: Pagefind 中文搜索页与 Cloudflare Pages 部署流水线"
```

---

## 收尾说明（超出本计划范围的后续事项）

- **内容批量填充**：跑 `npm run extract` 生成全量骨架草稿，按版本人工校对补全（建议从最新版本往回补）；这是内容工作，不是工程任务。
- **移动端纵向降级**（spec §4）：首版画布可缩放平移在移动端可用；专门的纵向单列布局作为后续迭代。
- **底部横向进度滑条**（spec §4）：首版用 React Flow 的缩放/平移 + fitView 承担导航；仿游戏的底部滑条组件作为后续迭代。
- **封面 WebP 批量压缩**、ICP 备案与国内 CDN：内容成型后再做。

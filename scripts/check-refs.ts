/**
 * 构建期引用完整性校验 CLI（`npm run check:refs`，已接入 `npm run build`）。
 *
 * 直接用 `yaml` 包解析 content 目录，不依赖 Astro 运行时。执行三类检查：
 *   1. 前置任务（prerequisites）依赖图环检测；
 *   2. archon 任务不允许有 anchor 的业务规则；
 *   3. 跨集合引用完整性（Astro 7 的 reference() 对悬空引用不会中断构建）。
 * 任一失败即打印全部错误并 exit 1。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse } from 'yaml';
import { findCycle } from '../src/lib/graph-check';
import { checkReferences, type RefDb } from '../src/lib/ref-check';

/** 读取一个内容目录，返回 { id(=文件名去掉 .yaml) → 解析后的数据 }。 */
function loadDir(dir: string): Record<string, any> {
  const out: Record<string, any> = {};
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.yaml'))) {
    out[basename(file, '.yaml')] = parse(readFileSync(join(dir, file), 'utf8'));
  }
  return out;
}

const quests = loadDir('content/quests');
const versions = loadDir('content/versions');
const characters = loadDir('content/characters');
const videos = loadDir('content/videos');
const foreshadows = loadDir('content/foreshadows');

const errors: string[] = [];

// 1) 前置任务环检测 + 2) archon anchor 规则
const edges: Array<[string, string]> = [];
for (const [id, data] of Object.entries(quests)) {
  for (const pre of data.prerequisites ?? []) edges.push([id, String(pre)]);
  if (data.anchor && data.type === 'archon') {
    errors.push(`${id}: archon 任务不允许有 anchor`);
  }
}
const cycle = findCycle(edges);
if (cycle) errors.push(`前置任务存在环: ${cycle.join(' → ')}`);

// 3) 跨集合引用完整性
const db: RefDb = {
  quests,
  foreshadows,
  versions,
  characters: new Set(Object.keys(characters)),
  videos: new Set(Object.keys(videos)),
};
errors.push(...checkReferences(db));

// 4) series 孤儿检测：全库只出现一次的 series 多半是打错了字（仅警告，不阻断构建）
const seriesCount = new Map<string, number>();
for (const data of Object.values(quests)) {
  if (data.series) seriesCount.set(data.series, (seriesCount.get(data.series) ?? 0) + 1);
}
for (const [s, n] of seriesCount) {
  if (n === 1) console.warn(`警告: series "${s}" 只有一个成员，请确认不是拼写错误`);
}

if (errors.length) {
  console.error('引用校验失败:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('引用校验通过');

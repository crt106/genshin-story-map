import type { CanvasQuestData } from './canvas-types';

const ARCHON_DX = 560;
// 主线卡宽 480(中心240)、分支条宽 360(中心180)：偏移 60 使两者中心对齐，
// 连接线得以走垂直干线（对照游戏「旅行历程」的下挂视觉）。
const BRANCH_X_OFFSET = 60;
const BRANCH_Y0 = 352;
const BRANCH_DY = 140;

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

  // 每个锚点下的分支纵向串链（锚点→分支1→分支2…），连接线成一条垂直干线
  const stackCount = new Map<string, number>(); // key '' = 无锚点
  const lastInStack = new Map<string, string>();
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
    const prev = lastInStack.get(key) ?? anchorId;
    if (prev) edges.push({ id: `e-${prev}-${b.id}`, source: prev, target: b.id });
    lastInStack.set(key, b.id);
  }
  return { nodes, edges };
}

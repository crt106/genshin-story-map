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

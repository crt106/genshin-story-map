import type { CanvasQuestData } from './canvas-types';

const ARCHON_DX = 560;
// 主线卡宽 480(中心240)、分支条宽 360(中心180)：偏移 60 使两者中心对齐，
// 连接线得以走垂直干线（对照游戏「旅行历程」的下挂视觉）。
const BRANCH_X_OFFSET = 60;
const BRANCH_Y0 = 384;
const BRANCH_DY = 150;
const SERIES_DX = 400;   // 幽灵节点挂在系列节点右侧
const SERIES_DY_PREV = -30;
const SERIES_DY_NEXT = 56;

export interface SeriesLinkData {
  targetQuestId: string; targetVersion: string; label: string; direction: 'prev' | 'next';
}
export interface CanvasNode {
  id: string; type: 'archon' | 'branch' | 'seriesLink';
  position: { x: number; y: number }; data: CanvasQuestData | SeriesLinkData;
}
export interface CanvasEdge { id: string; source: string; target: string; kind?: 'series' }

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
  }
  return { nodes, edges };
}

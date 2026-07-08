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

  it('分支中心与主线卡中心对齐（偏移60）并按序堆叠', () => {
    const { nodes } = layoutVersionCanvas([
      q('a1', 'archon', 100), q('s1', 'story', 110, 'a1'), q('w1', 'world', 120, 'a1'),
    ]);
    const s1 = nodes.find((n) => n.id === 's1')!;
    const w1 = nodes.find((n) => n.id === 'w1')!;
    expect(s1.position).toEqual({ x: 60, y: 384 });
    expect(w1.position).toEqual({ x: 60, y: 534 });
    expect(s1.type).toBe('branch');
  });

  it('同锚点分支纵向串链：锚点→分支1→分支2', () => {
    const { edges } = layoutVersionCanvas([
      q('a1', 'archon', 100), q('s1', 'story', 110, 'a1'), q('w1', 'world', 120, 'a1'),
    ]);
    expect(edges).toContainEqual({ id: 'e-a1-s1', source: 'a1', target: 's1' });
    expect(edges).toContainEqual({ id: 'e-s1-w1', source: 's1', target: 'w1' });
    expect(edges.find((e) => e.source === 'a1' && e.target === 'w1')).toBeUndefined();
  });

  it('无 anchor 的分支挂到 order 之前最近的 archon', () => {
    const { nodes } = layoutVersionCanvas([
      q('a1', 'archon', 100), q('a2', 'archon', 200), q('s1', 'story', 250),
    ]);
    expect(nodes.find((n) => n.id === 's1')!.position.x).toBe(560 + 60);
  });

  it('完全没有 archon 时分支从 x=60 开始纵向排布且串链', () => {
    const { nodes, edges } = layoutVersionCanvas([q('w1', 'world', 100), q('w2', 'world', 110)]);
    expect(nodes.find((n) => n.id === 'w1')!.position).toEqual({ x: 60, y: 384 });
    expect(edges).toContainEqual({ id: 'e-w1-w2', source: 'w1', target: 'w2' });
  });
});

describe('series 幽灵节点', () => {
  const withNext = {
    ...q('w1', 'world', 110, 'a1'),
    seriesNext: { questId: 'wx', title: '未完成的喜剧', version: '4.1' },
  };
  const withPrev = {
    ...q('w1', 'world', 110, 'a1'),
    seriesPrev: { questId: 'wp', title: '藻海的寻踪', version: '4.0' },
  };

  it('seriesNext 幽灵胶囊占下一堆叠槽位，node→ghost 虚线边', () => {
    const { nodes, edges } = layoutVersionCanvas([q('a1', 'archon', 100), withNext]);
    const ghost = nodes.find((n) => n.id === 'w1-series-next')!;
    expect(ghost.type).toBe('seriesLink');
    expect(ghost.position).toEqual({ x: 60 + 50, y: 384 + 150 });
    expect(ghost.data).toMatchObject({ targetQuestId: 'wx', targetVersion: '4.1', direction: 'next' });
    expect((ghost.data as any).label).toContain('4.1');
    expect(edges).toContainEqual({ id: 'e-w1-w1-series-next', source: 'w1', target: 'w1-series-next', kind: 'series' });
  });

  it('seriesPrev 幽灵胶囊占下一堆叠槽位，node→ghost 虚线边', () => {
    const { nodes, edges } = layoutVersionCanvas([q('a1', 'archon', 100), withPrev]);
    const ghost = nodes.find((n) => n.id === 'w1-series-prev')!;
    expect(ghost.position).toEqual({ x: 60 + 50, y: 384 + 150 });
    expect(edges).toContainEqual({ id: 'e-w1-w1-series-prev', source: 'w1', target: 'w1-series-prev', kind: 'series' });
  });

  it('幽灵节点占用堆叠槽位，后续分支顺延', () => {
    const { nodes, edges } = layoutVersionCanvas([q('a1', 'archon', 100), withNext, q('w2', 'world', 120, 'a1')]);
    expect(nodes.find((n) => n.id === 'w2')!.position).toEqual({ x: 60, y: 384 + 300 });
    expect(edges).toContainEqual({ id: 'e-w1-series-next-w2', source: 'w1-series-next', target: 'w2' });
  });

  it('同节点 prev+next 两胶囊依次占两个槽位并串链', () => {
    const withBoth = {
      ...q('w1', 'world', 110, 'a1'),
      seriesPrev: { questId: 'wp', title: '藻海的寻踪', version: '4.0' },
      seriesNext: { questId: 'wx', title: '未完成的喜剧', version: '4.1' },
    };
    const { nodes, edges } = layoutVersionCanvas([q('a1', 'archon', 100), withBoth]);
    expect(nodes.find((n) => n.id === 'w1-series-prev')!.position).toEqual({ x: 60 + 50, y: 384 + 150 });
    expect(nodes.find((n) => n.id === 'w1-series-next')!.position).toEqual({ x: 60 + 50, y: 384 + 300 });
    expect(edges).toContainEqual({ id: 'e-w1-w1-series-prev', source: 'w1', target: 'w1-series-prev', kind: 'series' });
    expect(edges).toContainEqual({ id: 'e-w1-series-prev-w1-series-next', source: 'w1-series-prev', target: 'w1-series-next', kind: 'series' });
  });
});

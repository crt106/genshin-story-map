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
    expect(s1.position).toEqual({ x: 60, y: 360 });
    expect(w1.position).toEqual({ x: 60, y: 530 });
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
    expect(nodes.find((n) => n.id === 'w1')!.position).toEqual({ x: 60, y: 360 });
    expect(edges).toContainEqual({ id: 'e-w1-w2', source: 'w1', target: 'w2' });
  });
});

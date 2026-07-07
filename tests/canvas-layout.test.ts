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

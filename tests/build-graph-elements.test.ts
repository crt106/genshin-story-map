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
  it('同一伏笔在同一任务埋设并回收时只生成一条边（去重）', () => {
    const dup = {
      ...input,
      foreshadows: [{ id: 'f1', title: '灾变真相', questIds: ['aq-5-0-1', 'aq-5-0-1'], characterIds: ['mavuika'] }],
    };
    const els = buildGraphElements(dup);
    const questEdges = els.filter((e) => e.data.id === 'e-f1-q-aq-5-0-1');
    expect(questEdges).toHaveLength(1);
    const edgeIds = els.filter((e) => 'source' in e.data).map((e) => e.data.id);
    expect(new Set(edgeIds).size).toBe(edgeIds.length);
  });
});

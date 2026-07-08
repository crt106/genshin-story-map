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

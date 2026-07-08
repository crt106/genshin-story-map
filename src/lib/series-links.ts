// 同 series 任务按（版本发布日期，order）排序成链，推导跨版本前后邻居。
// 纯函数，不依赖 astro:content，由 build-canvas-data 与测试共同消费。
import type { SeriesNeighbor } from './canvas-types';

export interface SeriesQuestInput {
  id: string; series?: string; order: number;
  versionId: string; versionDate: number; title: string;
}
export interface SeriesLinkPair { prev?: SeriesNeighbor; next?: SeriesNeighbor }

export function buildSeriesLinks(quests: SeriesQuestInput[]): Map<string, SeriesLinkPair> {
  const bySeries = new Map<string, SeriesQuestInput[]>();
  for (const q of quests) {
    if (!q.series) continue;
    bySeries.set(q.series, [...(bySeries.get(q.series) ?? []), q]);
  }
  const out = new Map<string, SeriesLinkPair>();
  const toNeighbor = (x?: SeriesQuestInput): SeriesNeighbor | undefined =>
    x ? { questId: x.id, title: x.title, version: x.versionId } : undefined;
  for (const list of bySeries.values()) {
    list.sort((a, b) => a.versionDate - b.versionDate || a.order - b.order);
    list.forEach((q, i) => out.set(q.id, { prev: toNeighbor(list[i - 1]), next: toNeighbor(list[i + 1]) }));
  }
  return out;
}

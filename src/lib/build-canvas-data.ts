import { getCollection, getEntry } from 'astro:content';
import type { CanvasQuestData, ForeshadowLink, StepView } from './canvas-types';
import { buildSeriesLinks } from './series-links';

export async function buildCanvasData(ver: string): Promise<CanvasQuestData[]> {
  const quests = (await getCollection('quests')).filter((q) => q.data.version.id === ver);
  const foreshadows = await getCollection('foreshadows');
  const allQuests = await getCollection('quests');
  const titleOf = (id: string) => allQuests.find((q) => q.id === id);
  const versions = await getCollection('versions');
  const dateOf = new Map(versions.map((v) => [v.id, v.data.releaseDate.valueOf()]));
  const seriesLinks = buildSeriesLinks(allQuests.map((aq) => ({
    id: aq.id, series: aq.data.series, order: aq.data.order,
    versionId: aq.data.version.id, versionDate: dateOf.get(aq.data.version.id) ?? 0,
    title: aq.data.title,
  })));

  return Promise.all(quests.map(async (q) => {
    const characters = await Promise.all(q.data.characters.map(async (ref) => {
      const c = (await getEntry(ref))!;
      return { id: c.id, name: c.data.name, avatar: c.data.avatar };
    }));

    const steps: StepView[] = await Promise.all(q.data.steps.map(async (s) => {
      const video = s.video ? (await getEntry(s.video))! : undefined;
      return {
        when: s.when, label: s.label, spoiler: s.spoiler || (video?.data.spoiler ?? false),
        image: s.image,
        video: video ? { bv: video.data.bv, title: video.data.title, cover: video.data.cover } : undefined,
      };
    }));

    const links: ForeshadowLink[] = [];
    for (const f of foreshadows) {
      for (const [role, list] of [['planted', f.data.plantedAt], ['revealed', f.data.revealedAt]] as const) {
        const here = list.find((p) => p.quest.id === q.id);
        if (!here) continue;
        const others = [...f.data.plantedAt, ...f.data.revealedAt]
          .filter((p) => p.quest.id !== q.id)
          .map((p) => {
            const oq = titleOf(p.quest.id);
            return oq ? { id: oq.id, title: oq.data.title, version: oq.data.version.id } : null;
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
        links.push({
          foreshadowId: f.id, foreshadowTitle: f.data.title, role,
          desc: here.desc, spoiler: here.spoiler, otherQuests: others,
        });
      }
    }

    return {
      id: q.id, type: q.data.type, title: q.data.title, chapter: q.data.chapter,
      order: q.data.order, anchor: q.data.anchor?.id, cover: q.data.cover,
      duration: q.data.duration, note: q.data.note,
      avatar: characters[0]?.avatar,
      seriesPrev: seriesLinks.get(q.id)?.prev, seriesNext: seriesLinks.get(q.id)?.next,
      characters, steps, foreshadows: links,
    };
  }));
}

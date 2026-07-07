/**
 * AnimeGameData 任务骨架提取核心逻辑（纯函数，供 CLI 与测试复用）。
 *
 * 从 Chapter/MainQuest 配置表 + TextMap 中解析出可人工校对的任务草稿。
 * 只处理 AQ（魔神任务）/LQ（传说任务）/WQ（世界任务）三类章节，其余（如 EQ 活动任务）跳过。
 * 关键字段缺失（可能因数据混淆或 TextMap 缺失）时记入 warnings 并跳过该条，不崩溃（spec §8）。
 */
export interface QuestDraft {
  id: string;
  type: 'archon' | 'story' | 'world';
  title: string;
  chapter: string;
  order: number;
}

const TYPE_MAP: Record<string, { type: QuestDraft['type']; prefix: string }> = {
  AQ: { type: 'archon', prefix: 'aq' },
  LQ: { type: 'story', prefix: 'lq' },
  WQ: { type: 'world', prefix: 'wq' },
};

export function extractQuestDrafts(agd: {
  chapters: any[];
  mainQuests: any[];
  textMap: Record<string, string>;
}): { drafts: QuestDraft[]; warnings: string[] } {
  const drafts: QuestDraft[] = [];
  const warnings: string[] = [];
  const tm = (hash: unknown) => agd.textMap[String(hash)] ?? '';

  for (const ch of agd.chapters) {
    const mapped = TYPE_MAP[ch.questType];
    if (!mapped) continue; // EQ/未知类型跳过
    if (ch.chapterNumTextMapHash == null || ch.chapterTitleTextMapHash == null) {
      warnings.push(`chapter ${ch.id}: 缺少章节标题字段（可能被混淆），已跳过`);
      continue;
    }
    const chapterLabel = [tm(ch.chapterNumTextMapHash), tm(ch.chapterTitleTextMapHash)]
      .filter(Boolean)
      .join('·');

    for (const mq of agd.mainQuests.filter((m: any) => m.chapterId === ch.id)) {
      if (mq.titleTextMapHash == null || !tm(mq.titleTextMapHash)) {
        warnings.push(`mainQuest ${mq.id}: 缺少标题（字段混淆或 TextMap 缺失），已跳过`);
        continue;
      }
      drafts.push({
        id: `${mapped.prefix}-${mq.id}`,
        type: mapped.type,
        title: tm(mq.titleTextMapHash),
        chapter: chapterLabel,
        order: mq.id,
      });
    }
  }
  return { drafts, warnings };
}

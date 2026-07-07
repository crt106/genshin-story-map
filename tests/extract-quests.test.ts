import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { extractQuestDrafts } from '@/lib/extract-quests-core';

const fx = (p: string) => JSON.parse(readFileSync(`tests/fixtures/agd/${p}`, 'utf8'));
const agd = {
  chapters: fx('ExcelBinOutput/ChapterExcelConfigData.json'),
  mainQuests: fx('ExcelBinOutput/MainQuestExcelConfigData.json'),
  textMap: fx('TextMap/TextMapCHS.json'),
};

describe('extractQuestDrafts', () => {
  it('AQ→archon、LQ→story，标题与章节从 TextMap 解析', () => {
    const { drafts } = extractQuestDrafts(agd);
    const aq = drafts.find((d) => d.id === 'aq-50001')!;
    expect(aq).toMatchObject({ type: 'archon', title: '炽烈的还魂之诗', chapter: '第五章·第一幕', order: 50001 });
    const lq = drafts.find((d) => d.id === 'lq-60001')!;
    expect(lq).toMatchObject({ type: 'story', title: '玛拉之水', chapter: '沉玉之章·第一幕' });
  });

  it('EQ 章节被跳过', () => {
    const { drafts } = extractQuestDrafts(agd);
    expect(drafts.find((d) => d.order === 70001)).toBeUndefined();
  });

  it('缺 titleTextMapHash 的任务与缺字段的章节进 warnings 且不崩溃', () => {
    const { drafts, warnings } = extractQuestDrafts(agd);
    expect(drafts.find((d) => d.order === 60002)).toBeUndefined();
    expect(warnings.some((w) => w.includes('60002'))).toBe(true);
    expect(warnings.some((w) => w.includes('4001'))).toBe(true);
  });
});

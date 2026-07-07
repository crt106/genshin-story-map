/**
 * 任务骨架提取 CLI（`npm run extract`）。
 *
 * 读取环境变量 AGD_PATH（AnimeGameData 本地浅克隆路径），解析出任务草稿并写入
 * `content/quests/_drafts/{id}.yaml`。glob pattern `*.yaml` 不递归子目录，故草稿不会进构建。
 * `content/quests/` 已存在同名正式文件时跳过。人工校对后填字段再移入 content/quests/。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { extractQuestDrafts } from '../src/lib/extract-quests-core';

const AGD = process.env.AGD_PATH;
if (!AGD || !existsSync(AGD)) {
  console.error('请设置 AGD_PATH 环境变量指向 AnimeGameData 本地克隆目录');
  console.error('浅克隆: git clone --depth 1 https://github.com/DimbreathBot/AnimeGameData');
  process.exit(1);
}

const read = (p: string) => JSON.parse(readFileSync(join(AGD, p), 'utf8'));
// 6.x 起 TextMap 拆分为主文件 + Medium 文件（章节名等哈希在 Medium 里），存在则合并
const textMap = read('TextMap/TextMapCHS.json');
if (existsSync(join(AGD, 'TextMap/TextMap_MediumCHS.json'))) {
  Object.assign(textMap, read('TextMap/TextMap_MediumCHS.json'));
}
const { drafts, warnings } = extractQuestDrafts({
  chapters: read('ExcelBinOutput/ChapterExcelConfigData.json'),
  mainQuests: read('ExcelBinOutput/MainQuestExcelConfigData.json'),
  textMap,
});

const OUT = 'content/quests/_drafts';
mkdirSync(OUT, { recursive: true });
let written = 0,
  skipped = 0;
for (const d of drafts) {
  if (existsSync(join('content/quests', `${d.id}.yaml`))) {
    skipped++;
    continue;
  }
  writeFileSync(
    join(OUT, `${d.id}.yaml`),
    stringify({
      type: d.type,
      title: d.title,
      chapter: d.chapter,
      version: 'FILLME',
      region: 'FILLME',
      order: d.order,
    })
  );
  written++;
}
console.log(`草稿 ${written} 个 → ${OUT}（已有正式文件跳过 ${skipped} 个）`);
if (warnings.length) {
  console.warn(`警告 ${warnings.length} 条:\n` + warnings.map((w) => `  - ${w}`).join('\n'));
}
console.log('人工流程：校对草稿 → 填 version/region/anchor/steps → 移入 content/quests/');

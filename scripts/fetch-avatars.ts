/**
 * 角色侧脸头像抓取 CLI（npm run fetch-avatars）。
 * AGD 解析中文名→sideIconName，从 enka.network 游戏 UI CDN 下载 PNG 到 public/avatars/，
 * 成功后回写角色 YAML 的 avatar 字段。幂等：已有 avatar 且文件存在则跳过。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse, stringify } from 'yaml';
import { resolveSideIcons } from '../src/lib/fetch-avatars-core';

const AGD = process.env.AGD_PATH ?? 'D:/ProgramSource2/AnimeGameData';
const DIR = 'content/characters';
const OUT = 'public/avatars';
mkdirSync(OUT, { recursive: true });

const readJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const textMap: Record<string, string> = readJson(join(AGD, 'TextMap/TextMapCHS.json'));
const mediumPath = join(AGD, 'TextMap/TextMap_MediumCHS.json');
if (existsSync(mediumPath)) Object.assign(textMap, readJson(mediumPath));
const avatars = readJson(join(AGD, 'ExcelBinOutput/AvatarExcelConfigData.json'));

const chars = readdirSync(DIR).filter((f) => f.endsWith('.yaml')).map((f) => ({
  file: join(DIR, f), id: basename(f, '.yaml'),
  data: parse(readFileSync(join(DIR, f), 'utf8')),
}));
const { matches, warnings } = resolveSideIcons(
  chars.map((c) => ({ id: c.id, name: c.data.name })), { avatars, textMap });
for (const w of warnings) console.warn(`✗ ${w}`);

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
for (const m of matches) {
  const c = chars.find((x) => x.id === m.id)!;
  const png = join(OUT, `${m.id}.png`);
  if (c.data.avatar && existsSync(png)) continue;
  try {
    const res = await fetch(`https://enka.network/ui/${m.sideIconName}.png`);
    if (!res.ok) throw new Error(`头像下载失败 HTTP ${res.status}`);
    writeFileSync(png, Buffer.from(await res.arrayBuffer()));
    c.data.avatar = `/avatars/${m.id}.png`;
    writeFileSync(c.file, stringify(c.data));
    console.log(`✓ ${m.id}: ${m.sideIconName}`);
  } catch (e) {
    console.warn(`✗ ${m.id}: ${(e as Error).message}（保留旧数据继续）`);
  }
  await sleep(300);
}
console.log('完成');

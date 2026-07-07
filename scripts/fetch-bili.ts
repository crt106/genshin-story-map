import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse, stringify } from 'yaml';
import { fetchVideoMeta } from '../src/lib/fetch-bili-core';

const DIR = 'content/videos';
const COVER_DIR = 'public/covers/videos';
mkdirSync(COVER_DIR, { recursive: true });
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

for (const file of readdirSync(DIR).filter((f) => f.endsWith('.yaml'))) {
  const id = basename(file, '.yaml');
  const path = join(DIR, file);
  const data = parse(readFileSync(path, 'utf8'));
  const coverPath = join(COVER_DIR, `${id}.jpg`);
  if (data.title && existsSync(coverPath)) continue;

  try {
    const meta = await fetchVideoMeta(data.bv, { fetchImpl: fetch, sleep });
    const img = await fetch(meta.pic, { headers: { Referer: 'https://www.bilibili.com/' } });
    if (!img.ok) throw new Error(`封面下载失败 HTTP ${img.status} bv=${data.bv}`);
    writeFileSync(coverPath, Buffer.from(await img.arrayBuffer()));
    data.title = meta.title;
    data.cover = `/covers/videos/${id}.jpg`;
    writeFileSync(path, stringify(data));
    console.log(`✓ ${id}: ${meta.title}`);
  } catch (e) {
    console.warn(`✗ ${id}: ${(e as Error).message}（保留旧数据继续）`);
  }
  await sleep(1000);
}
console.log('完成');

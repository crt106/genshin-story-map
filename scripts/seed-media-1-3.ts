import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';

interface VideoSeed { id: string; bv: string; type: 'versionPV' | 'charDemo' | 'storyPV' | 'ep' | 'short' | 'fanwork' }

const versionVideos: VideoSeed[] = [
  { id: 'v-1-0-pv', bv: 'BV1P4411T73c', type: 'versionPV' },
  { id: 'v-1-1-pv', bv: 'BV1ff4y1B7Wb', type: 'versionPV' },
  { id: 'v-1-2-pv', bv: 'BV12a4y1W721', type: 'versionPV' },
  { id: 'v-1-3-pv', bv: 'BV1Gv4y1f7gK', type: 'versionPV' },
  { id: 'v-1-4-pv', bv: 'BV1kN41197kT', type: 'versionPV' },
  { id: 'v-1-5-pv', bv: 'BV1tU4y1h7KB', type: 'versionPV' },
  { id: 'v-1-6-pv', bv: 'BV15v411V7ib', type: 'versionPV' },
  { id: 'v-2-0-pv', bv: 'BV1Lo4y1X7xY', type: 'versionPV' },
  { id: 'v-2-1-pv', bv: 'BV1XQ4y1y7Wk', type: 'versionPV' },
  { id: 'v-2-2-pv', bv: 'BV17b4y117dT', type: 'versionPV' },
  { id: 'v-2-3-pv', bv: 'BV19L4y1q7vS', type: 'versionPV' },
  { id: 'v-2-4-pv', bv: 'BV12D4y1c76E', type: 'versionPV' },
  { id: 'v-2-5-pv', bv: 'BV1Er4y1h7FX', type: 'versionPV' },
  { id: 'v-2-6-pv', bv: 'BV1Ni4y1y7Zp', type: 'versionPV' },
  { id: 'v-2-7-pv', bv: 'BV18F411L7Nj', type: 'versionPV' },
  { id: 'v-2-8-pv', bv: 'BV1yL4y1w7ut', type: 'versionPV' },
  { id: 'v-3-0-pv', bv: 'BV19a411P7zk', type: 'versionPV' },
  { id: 'v-3-1-pv', bv: 'BV1yd4y1u7ef', type: 'versionPV' },
  { id: 'v-3-2-pv', bv: 'BV1QP4y1U7D2', type: 'versionPV' },
  { id: 'v-3-3-pv', bv: 'BV12K411975v', type: 'versionPV' },
  { id: 'v-3-4-pv', bv: 'BV1fR4y127PT', type: 'versionPV' },
  { id: 'v-3-5-pv', bv: 'BV1ZM4y1f7FH', type: 'versionPV' },
  { id: 'v-3-6-pv', bv: 'BV1Ds4y1J7n3', type: 'versionPV' },
  { id: 'v-3-7-pv', bv: 'BV1MM4y1t7v1', type: 'versionPV' },
  { id: 'v-3-8-pv', bv: 'BV1ju41187cv', type: 'versionPV' },
];

const demoVideos: VideoSeed[] = [
  { id: 'v-zhongli-demo', bv: 'BV1hD4y1X7Rm', type: 'charDemo' },
  { id: 'v-xiao-demo', bv: 'BV1Th411C7ex', type: 'charDemo' },
  { id: 'v-hu-tao-demo', bv: 'BV1jU4y1p73u', type: 'charDemo' },
  { id: 'v-kazuha-demo', bv: 'BV1364y197Kt', type: 'charDemo' },
  { id: 'v-ayaka-demo', bv: 'BV1w44y1m79B', type: 'charDemo' },
  { id: 'v-yoimiya-demo', bv: 'BV1Ro4y1S7f1', type: 'charDemo' },
  { id: 'v-raiden-demo', bv: 'BV1kb4y1m7e7', type: 'charDemo' },
  { id: 'v-kokomi-demo', bv: 'BV1z44y1b7cQ', type: 'charDemo' },
  { id: 'v-itto-demo', bv: 'BV1wr4y1D7Mg', type: 'charDemo' },
  { id: 'v-shenhe-demo', bv: 'BV1K3411e7Mk', type: 'charDemo' },
  { id: 'v-yae-demo', bv: 'BV1M341177YQ', type: 'charDemo' },
  { id: 'v-ayato-demo', bv: 'BV1wa41147eh', type: 'charDemo' },
  { id: 'v-yelan-demo', bv: 'BV1tY4y1V7mt', type: 'charDemo' },
  { id: 'v-tighnari-demo', bv: 'BV1zG41147eX', type: 'charDemo' },
  { id: 'v-cyno-demo', bv: 'BV1U14y1h7UE', type: 'charDemo' },
  { id: 'v-nilou-demo', bv: 'BV1AP411E773', type: 'charDemo' },
  { id: 'v-nahida-demo', bv: 'BV1PP4y1U7qA', type: 'charDemo' },
  { id: 'v-wanderer-demo', bv: 'BV1BW4y1u7CY', type: 'charDemo' },
  { id: 'v-alhaitham-demo', bv: 'BV1uW4y1G7rM', type: 'charDemo' },
  { id: 'v-dehya-demo', bv: 'BV1Fo4y1a7Q9', type: 'charDemo' },
  { id: 'v-baizhu-demo', bv: 'BV1WM411G7QZ', type: 'charDemo' },
  { id: 'v-mika-demo', bv: 'BV1PM4y1k7jZ', type: 'charDemo' },
];

const versionDemoMap: Record<string, string[]> = {
  '1.1': ['v-zhongli-demo'],
  '1.3': ['v-xiao-demo'],
  '1.5': ['v-zhongli-demo'],
  '1.6': ['v-kazuha-demo'],
  '2.0': ['v-ayaka-demo', 'v-yoimiya-demo'],
  '2.1': ['v-raiden-demo', 'v-kokomi-demo'],
  '2.3': ['v-itto-demo'],
  '2.4': ['v-shenhe-demo'],
  '2.5': ['v-yae-demo'],
  '2.6': ['v-ayato-demo'],
  '2.7': ['v-yelan-demo'],
  '3.0': ['v-tighnari-demo'],
  '3.1': ['v-cyno-demo', 'v-nilou-demo'],
  '3.2': ['v-nahida-demo'],
  '3.3': ['v-wanderer-demo'],
  '3.4': ['v-alhaitham-demo'],
  '3.5': ['v-dehya-demo', 'v-mika-demo'],
  '3.6': ['v-baizhu-demo'],
};

const questVideoMap: Record<string, string> = {
  'aq-1-0-1': 'v-1-0-pv',
  'aq-1-0-2': 'v-1-0-pv',
  'aq-1-0-3': 'v-1-0-pv',
  'aq-1-0-4': 'v-1-0-pv',
  'aq-1-0-5': 'v-1-0-pv',
  'aq-1-1-1': 'v-1-1-pv',
  'lq-albedo-1': 'v-1-2-pv',
  'lq-amber-1': 'v-1-0-pv',
  'lq-kaeya-1': 'v-1-0-pv',
  'lq-lisa-1': 'v-1-0-pv',
  'lq-diluc-1': 'v-1-0-pv',
  'lq-razor-1': 'v-1-0-pv',
  'lq-klee-1': 'v-1-0-pv',
  'lq-venti-1': 'v-1-0-pv',
  'lq-mona-1': 'v-1-0-pv',
  'lq-xiangling-1': 'v-1-0-pv',
  'lq-xingqiu-1': 'v-1-0-pv',
  'lq-tartaglia-1': 'v-1-1-pv',
  'lq-zhongli-1': 'v-zhongli-demo',
  'lq-xiao-1': 'v-xiao-demo',
  'aq-1-4-1': 'v-1-4-pv',
  'lq-zhongli-2': 'v-1-5-pv',
  'lq-eula-1': 'v-1-5-pv',
  'ev-1-6-1': 'v-1-6-pv',
  'aq-1-6-1': 'v-kazuha-demo',
  'aq-2-0-1': 'v-2-0-pv',
  'aq-2-0-2': 'v-2-0-pv',
  'lq-ayaka-1': 'v-ayaka-demo',
  'lq-yoimiya-1': 'v-yoimiya-demo',
  'aq-2-1-1': 'v-2-1-pv',
  'lq-raiden-1': 'v-raiden-demo',
  'lq-kokomi-1': 'v-kokomi-demo',
  'wq-tsurumi-1': 'v-2-2-pv',
  'lq-itto-1': 'v-itto-demo',
  'aq-2-4-1': 'v-2-4-pv',
  'lq-raiden-2': 'v-raiden-demo',
  'lq-yae-1': 'v-yae-demo',
  'aq-2-6-1': 'v-2-6-pv',
  'lq-ayato-1': 'v-ayato-demo',
  'aq-2-7-1': 'v-2-7-pv',
  'lq-yelan-1': 'v-yelan-demo',
  'lq-kazuha-1': 'v-kazuha-demo',
  'ev-2-8-1': 'v-2-8-pv',
  'aq-3-0-1': 'v-3-0-pv',
  'aq-3-0-2': 'v-3-0-pv',
  'lq-tighnari-1': 'v-tighnari-demo',
  'aq-3-1-1': 'v-3-1-pv',
  'aq-3-1-2': 'v-3-1-pv',
  'lq-cyno-1': 'v-cyno-demo',
  'lq-nilou-1': 'v-nilou-demo',
  'aq-3-2-1': 'v-3-2-pv',
  'lq-nahida-1': 'v-nahida-demo',
  'aq-3-3-1': 'v-3-3-pv',
  'lq-alhaitham-1': 'v-alhaitham-demo',
  'aq-3-5-1': 'v-3-5-pv',
  'lq-dehya-1': 'v-dehya-demo',
  'lq-nahida-2': 'v-nahida-demo',
  'lq-baizhu-1': 'v-baizhu-demo',
  'lq-yoimiya-2': 'v-3-7-pv',
  'ev-3-8-1': 'v-3-8-pv',
  'lq-kaeya-2': 'v-3-8-pv',
};

function readYaml(path: string): any {
  return parse(readFileSync(path, 'utf8'));
}

function writeYaml(path: string, data: any) {
  writeFileSync(path, stringify(data, { lineWidth: 0 }), 'utf8');
}

for (const v of [...versionVideos, ...demoVideos]) {
  const path = join('content/videos', `${v.id}.yaml`);
  if (existsSync(path)) continue;
  writeYaml(path, { bv: v.bv, type: v.type });
}

for (const v of versionVideos) {
  const ver = v.id.match(/^v-(\d-\d)-pv$/)?.[1]?.replace('-', '.');
  if (!ver) continue;
  const path = join('content/versions', `${ver}.yaml`);
  const data = readYaml(path);
  data.pv = [v.id];
  data.characterDemos = versionDemoMap[ver] ?? [];
  writeYaml(path, data);
}

for (const [questId, videoId] of Object.entries(questVideoMap)) {
  const path = join('content/quests', `${questId}.yaml`);
  if (!existsSync(path)) continue;
  const data = readYaml(path);
  data.steps = [
    { when: 'before', label: videoId.includes('-pv') ? '版本PV' : '角色演示', video: videoId },
    ...((data.steps ?? []).filter((s: any) => s.when !== 'before' || s.video !== videoId)),
  ];
  if (data.type === 'archon') data.cover = `/covers/videos/${videoId}.jpg`;
  writeYaml(path, data);
}

console.log('seeded 1.0-3.8 videos, version pv links, quest steps, and archon covers');

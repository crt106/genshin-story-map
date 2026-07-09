import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';

type QuestType = 'archon' | 'story' | 'world' | 'event';

interface VersionSeed {
  id: string;
  name: string;
  chapter: string;
  region: string;
  releaseDate: string;
  pv: string[];
  characterDemos?: string[];
}

interface CharacterSeed {
  id: string;
  name: string;
  region: string;
  bio: string;
}

interface VideoSeed {
  id: string;
  bv: string;
  type: 'versionPV' | 'charDemo' | 'storyPV' | 'ep' | 'short' | 'fanwork';
}

interface QuestSeed {
  id: string;
  type: QuestType;
  title: string;
  chapter: string;
  version: string;
  region: string;
  order: number;
  anchor?: string;
  duration?: string;
  note?: string;
  cover?: string;
  characters?: string[];
  prerequisites?: string[];
  steps?: Array<{ when: 'before' | 'play' | 'after'; label: string; video?: string; spoiler?: boolean }>;
}

const versions: VersionSeed[] = [
  { id: '6.0', name: '雪浪与苍林之舞', chapter: '空月之歌·第一幕~第二幕', region: 'nodkrai', releaseDate: '2025-09-10', pv: ['v-6-0-pv'] },
  { id: '6.1', name: '回望湮灭的月光', chapter: '空月之歌·第三幕~第四幕', region: 'nodkrai', releaseDate: '2025-10-22', pv: ['v-6-1-pv'] },
  { id: '6.2', name: '终北的夜行诗', chapter: '空月之歌·第五幕~第六幕', region: 'nodkrai', releaseDate: '2025-12-03', pv: ['v-6-2-pv'] },
  { id: '6.3', name: '如果在冬夜，一个旅人', chapter: '空月之歌·第七幕', region: 'nodkrai', releaseDate: '2026-01-14', pv: ['v-6-3-pv'] },
  { id: '6.4', name: '捕风的归客', chapter: '空月之歌·第八幕', region: 'nodkrai', releaseDate: '2026-02-25', pv: ['v-6-4-pv'] },
  { id: '6.5', name: '逢归的谶羽', chapter: '空月之歌·第九幕', region: 'nodkrai', releaseDate: '2026-04-08', pv: ['v-6-5-pv'] },
  { id: '6.6', name: '虚空劫灰往世书', chapter: '空月之歌·第十幕', region: 'nodkrai', releaseDate: '2026-05-20', pv: ['v-6-6-pv'] },
  { id: '6.7', name: '映夏！归乡？千灵节！', chapter: '空月之歌·夏日后日谈', region: 'nodkrai', releaseDate: '2026-07-01', pv: ['v-6-7-pv'] },
];

const videos: VideoSeed[] = [
  { id: 'v-6-0-pv', bv: 'BV1tEh9zZEXs', type: 'versionPV' },
  { id: 'v-6-1-pv', bv: 'BV1uP4nzxExX', type: 'versionPV' },
  { id: 'v-6-2-pv', bv: 'BV1HfUVBcEWw', type: 'versionPV' },
  { id: 'v-6-3-pv', bv: 'BV1EVvoBCEa6', type: 'versionPV' },
  { id: 'v-6-4-pv', bv: 'BV1mpcezbE1i', type: 'versionPV' },
  { id: 'v-6-5-pv', bv: 'BV11FX3BqETt', type: 'versionPV' },
  { id: 'v-6-6-pv', bv: 'BV1JvdgBvEC9', type: 'versionPV' },
  { id: 'v-6-7-pv', bv: 'BV1KRjF6WE4o', type: 'versionPV' },
];

const characters: CharacterSeed[] = [
  { id: 'lauma', name: '菈乌玛', region: 'nodkrai', bio: '诺德卡莱登场角色，与月之力和霜月相关剧情相连。' },
  { id: 'flins', name: '菲林斯', region: 'nodkrai', bio: '诺德卡莱登场角色，空月之歌前期剧情人物。' },
  { id: 'aino', name: '爱诺', region: 'nodkrai', bio: '诺德卡莱登场角色，空月之歌前期剧情人物。' },
  { id: 'nefer', name: '奈芙尔', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'durin', name: '杜林', region: 'mondstadt', bio: '与蒙德、龙脊雪山和空月之歌后续剧情相关的角色。' },
  { id: 'jahoda', name: '雅珂达', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'columbina', name: '哥伦比娅', region: 'snezhnaya', bio: '愚人众执行官之一，「少女」。' },
  { id: 'zibai', name: '兹白', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'illuga', name: '叶洛亚', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'varka', name: '法尔伽', region: 'mondstadt', bio: '西风骑士团大团长，蒙德远征队领袖。' },
  { id: 'lohen', name: '洛恩', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'linnea', name: '莉奈娅', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'nicole', name: '尼可', region: 'teyvat', bio: '魔女会成员之一，与提瓦特深层叙事相关。' },
  { id: 'prune', name: '布伦妮', region: 'nodkrai', bio: '诺德卡莱登场角色。' },
  { id: 'sandrone', name: '桑多涅', region: 'snezhnaya', bio: '愚人众执行官之一，「木偶」。' },
];

const quests: QuestSeed[] = [
  {
    id: 'aq-6-0-1', type: 'archon', title: '雪浪与苍林之舞', chapter: '空月之歌 第一幕',
    version: '6.0', region: 'nodkrai', order: 100, duration: '约3小时',
    cover: '/covers/videos/v-6-0-pv.jpg',
    characters: ['traveler', 'paimon', 'lauma', 'aino', 'flins'],
    prerequisites: ['aq-5-8-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-0-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-0-2', type: 'archon', title: '尘与灯的挽歌', chapter: '空月之歌 第二幕',
    version: '6.0', region: 'nodkrai', order: 110, duration: '约3小时',
    cover: '/covers/videos/v-6-0-pv.jpg',
    characters: ['traveler', 'paimon', 'lauma', 'aino', 'flins'],
    prerequisites: ['aq-6-0-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-0-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-nodkrai-east-west-1', type: 'world', title: '月之东，日之西', chapter: '诺德卡莱核心世界任务',
    version: '6.0', region: 'nodkrai', order: 210, anchor: 'aq-6-0-2', duration: '约2小时',
    characters: ['traveler'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-0-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-1-1', type: 'archon', title: '不存在的国土', chapter: '空月之歌 第三幕',
    version: '6.1', region: 'nodkrai', order: 100, duration: '约2小时',
    cover: '/covers/videos/v-6-1-pv.jpg',
    characters: ['traveler', 'paimon', 'nefer', 'flins'],
    prerequisites: ['aq-6-0-2'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-1-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-1-2', type: 'archon', title: '回望湮灭的月光', chapter: '空月之歌 第四幕',
    version: '6.1', region: 'nodkrai', order: 110, duration: '约2小时',
    cover: '/covers/videos/v-6-1-pv.jpg',
    characters: ['traveler', 'paimon', 'nefer', 'flins'],
    prerequisites: ['aq-6-1-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-1-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-2-1', type: 'archon', title: '终北的夜行诗', chapter: '空月之歌 第五幕',
    version: '6.2', region: 'nodkrai', order: 100, duration: '约2小时',
    cover: '/covers/videos/v-6-2-pv.jpg',
    characters: ['traveler', 'paimon', 'durin', 'varka', 'jahoda'],
    prerequisites: ['aq-6-1-2'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-2-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-2-2', type: 'archon', title: '散于晨雾的月芒', chapter: '空月之歌 第六幕',
    version: '6.2', region: 'nodkrai', order: 110, duration: '约2小时',
    cover: '/covers/videos/v-6-2-pv.jpg',
    characters: ['traveler', 'paimon', 'durin', 'varka', 'jahoda'],
    prerequisites: ['aq-6-2-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-2-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-3-1', type: 'archon', title: '如果在冬夜，一个旅人', chapter: '空月之歌 第七幕',
    version: '6.3', region: 'nodkrai', order: 100, duration: '约2.5小时',
    cover: '/covers/videos/v-6-3-pv.jpg',
    characters: ['traveler', 'paimon', 'columbina', 'lauma'],
    prerequisites: ['aq-6-2-2'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-3-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-4-1', type: 'archon', title: '真实之月', chapter: '空月之歌 第八幕',
    version: '6.4', region: 'nodkrai', order: 100, duration: '约2小时',
    cover: '/covers/videos/v-6-4-pv.jpg',
    characters: ['traveler', 'paimon', 'zibai', 'illuga'],
    prerequisites: ['aq-6-3-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-4-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-5-1', type: 'archon', title: '身土坏空，五蕴识转', chapter: '空月之歌 第九幕',
    version: '6.5', region: 'nodkrai', order: 100, duration: '约2小时',
    cover: '/covers/videos/v-6-5-pv.jpg',
    characters: ['traveler', 'paimon', 'nicole', 'linnea'],
    prerequisites: ['aq-6-4-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-5-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'aq-6-6-1', type: 'archon', title: '道成千壑，因果异灭', chapter: '空月之歌 第十幕',
    version: '6.6', region: 'nodkrai', order: 100, duration: '约2.5小时',
    cover: '/covers/videos/v-6-6-pv.jpg',
    characters: ['traveler', 'paimon', 'sandrone', 'columbina', 'nicole'],
    prerequisites: ['aq-6-5-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-6-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'ev-6-7-1', type: 'event', title: '映夏！归乡？千灵节！', chapter: '空月之歌夏日版本活动',
    version: '6.7', region: 'nodkrai', order: 100, duration: '约2小时',
    anchor: 'aq-6-6-1',
    characters: ['traveler', 'paimon', 'sandrone'],
    prerequisites: ['aq-6-6-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-7-pv' }, { when: 'play', label: '做活动' }],
  },
];

function writeYamlIfMissing(dir: string, id: string, data: unknown): 'written' | 'skipped' {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${id}.yaml`);
  if (existsSync(path)) return 'skipped';
  writeFileSync(path, stringify(data, { lineWidth: 0 }), 'utf8');
  return 'written';
}

function updateYaml(path: string, mutate: (data: any) => void): 'updated' | 'missing' {
  if (!existsSync(path)) return 'missing';
  const data = parse(readFileSync(path, 'utf8'));
  mutate(data);
  writeFileSync(path, stringify(data, { lineWidth: 0 }), 'utf8');
  return 'updated';
}

let written = 0;
let skipped = 0;
for (const v of videos) {
  const { id, ...data } = v;
  const res = writeYamlIfMissing('content/videos', id, data);
  res === 'written' ? written++ : skipped++;
}
for (const v of versions) {
  const { id, ...data } = v;
  const res = writeYamlIfMissing('content/versions', id, { ...data, characterDemos: data.characterDemos ?? [] });
  if (res === 'written') written++;
  else {
    skipped++;
    updateYaml(join('content/versions', `${id}.yaml`), (existing) => {
      existing.pv = data.pv;
      existing.characterDemos = data.characterDemos ?? [];
    });
  }
}
for (const c of characters) {
  const { id, ...data } = c;
  const res = writeYamlIfMissing('content/characters', id, data);
  res === 'written' ? written++ : skipped++;
}
for (const q of quests) {
  const { id, ...data } = q;
  const normalized = {
    ...data,
    characters: data.characters ?? [],
    prerequisites: data.prerequisites ?? [],
    steps: data.steps ?? [{ when: 'play', label: '做任务' }],
  };
  const res = writeYamlIfMissing('content/quests', id, normalized);
  res === 'written' ? written++ : skipped++;
}

console.log(`history 6.0-6.7 seed complete: written=${written}, skipped=${skipped}`);

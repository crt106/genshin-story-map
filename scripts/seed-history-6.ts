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
  series?: string;
  duration?: string;
  note?: string;
  cover?: string;
  characters?: string[];
  prerequisites?: string[];
  steps?: Array<{ when: 'before' | 'play' | 'after'; label: string; video?: string; spoiler?: boolean }>;
}

const versions: VersionSeed[] = [
  { id: '6.0', name: '雪浪与苍林之舞', chapter: '空月之歌·第一幕~第二幕', region: 'nodkrai', releaseDate: '2025-09-10', pv: ['v-6-0-pv'], characterDemos: ['v-lauma-demo', 'v-flins-demo'] },
  { id: '6.1', name: '回望湮灭的月光', chapter: '空月之歌·第三幕~第四幕', region: 'nodkrai', releaseDate: '2025-10-22', pv: ['v-6-1-pv'], characterDemos: ['v-nefer-demo'] },
  { id: '6.2', name: '终北的夜行诗', chapter: '空月之歌·第五幕~第六幕', region: 'nodkrai', releaseDate: '2025-12-03', pv: ['v-6-2-pv'], characterDemos: ['v-durin-demo'] },
  { id: '6.3', name: '如果在冬夜，一个旅人', chapter: '空月之歌·第七幕', region: 'nodkrai', releaseDate: '2026-01-14', pv: ['v-6-3-pv'], characterDemos: ['v-columbina-pv', 'v-zibai-demo'] },
  { id: '6.4', name: '捕风的归客', chapter: '空月之歌·第八幕', region: 'nodkrai', releaseDate: '2026-02-25', pv: ['v-6-4-pv'], characterDemos: ['v-varka-demo'] },
  { id: '6.5', name: '逢归的谶羽', chapter: '空月之歌·第九幕', region: 'nodkrai', releaseDate: '2026-04-08', pv: ['v-6-5-pv'], characterDemos: ['v-linnea-demo'] },
  { id: '6.6', name: '虚空劫灰往世书', chapter: '空月之歌·第十幕', region: 'nodkrai', releaseDate: '2026-05-20', pv: ['v-6-6-pv'], characterDemos: ['v-nicole-pv', 'v-lohen-demo'] },
  { id: '6.7', name: '映夏！归乡？千灵节！', chapter: '空月之歌·夏日后日谈', region: 'nodkrai', releaseDate: '2026-07-01', pv: ['v-6-7-pv'], characterDemos: ['v-sandrone-demo'] },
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
  { id: 'v-lauma-demo', bv: 'BV1v5YPzNEVg', type: 'charDemo' },
  { id: 'v-flins-demo', bv: 'BV1TAnozgEpe', type: 'charDemo' },
  { id: 'v-nefer-demo', bv: 'BV1DrW1zsEzs', type: 'charDemo' },
  { id: 'v-durin-demo', bv: 'BV1vVSCBTELy', type: 'charDemo' },
  { id: 'v-columbina-pv', bv: 'BV1ZHiyBkExG', type: 'storyPV' },
  { id: 'v-zibai-demo', bv: 'BV11a6bBsEXw', type: 'charDemo' },
  { id: 'v-varka-demo', bv: 'BV1VrfiBMEsQ', type: 'charDemo' },
  { id: 'v-linnea-demo', bv: 'BV11BDhBsEXV', type: 'charDemo' },
  { id: 'v-nicole-pv', bv: 'BV1cX516vEu8', type: 'storyPV' },
  { id: 'v-lohen-demo', bv: 'BV1TnEt6MEHn', type: 'charDemo' },
  { id: 'v-sandrone-demo', bv: 'BV1k2KU6oEGB', type: 'charDemo' },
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
    version: '6.0', region: 'nodkrai', order: 210, anchor: 'aq-6-0-2', duration: '约3小时',
    series: 'moon-east-west',
    note: '6.0 诺德卡莱开图探索线，按“引导探索地图”的标准列为重要世界任务',
    characters: ['traveler'],
    prerequisites: ['aq-6-0-2'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-0-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-moon-half-step-1', type: 'world', title: '月谕的半步舞', chapter: '诺德卡莱探索世界任务',
    version: '6.0', region: 'nodkrai', order: 220, anchor: 'aq-6-0-2', duration: '约2小时',
    note: 'AGD 章节含「为一座绿色的岛屿…」「居于门户之石」「镜子、迷宫与国王」等，是会引导区域探索的世界任务线',
    characters: ['traveler', 'aino'],
    prerequisites: ['aq-6-0-2'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-0-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-empty-colors-1', type: 'world', title: '空寂的色彩', chapter: '诺德卡莱探索世界任务',
    version: '6.0', region: 'nodkrai', order: 230, anchor: 'aq-6-0-2', duration: '约2小时',
    note: 'AGD 章节含「旧世界的蓝调」「赤色涤净」「空域之外的色彩」，作为独立探索链入库',
    characters: ['traveler'],
    prerequisites: ['aq-6-0-2'],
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
    id: 'lq-nefer-1', type: 'story', title: '猎月人雷利尔线', chapter: '奈芙尔角色任务',
    version: '6.1', region: 'nodkrai', order: 210, anchor: 'aq-6-1-2', duration: '约1小时',
    note: '奈芙尔相关独立角色剧情，章名待以正式文本复核',
    characters: ['nefer'],
    prerequisites: ['aq-6-1-2'],
    steps: [{ when: 'before', label: '角色预告「游蛇衔影」', video: 'v-nefer-demo' }, { when: 'play', label: '做任务' }],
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
    id: 'lq-durin-1', type: 'story', title: '名为故事的魔法', chapter: '赤龙之章 第一幕',
    version: '6.2', region: 'mondstadt', order: 210, anchor: 'aq-6-2-2', duration: '约1.5小时',
    note: '杜林传说任务，承接蒙德与龙脊雪山长线',
    characters: ['durin'],
    prerequisites: ['aq-6-2-2'],
    steps: [{ when: 'before', label: '角色预告「为此诞生的故事」', video: 'v-durin-demo' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-mochizuki-1', type: 'world', title: '望月', chapter: '望月者计划',
    version: '6.2', region: 'nodkrai', order: 230, anchor: 'aq-6-2-2', duration: '约2小时',
    note: 'AGD 章节含「先驱」「天外来客」「望月者计划」，属于引导区域探索的世界任务线',
    characters: ['traveler', 'jahoda'],
    prerequisites: ['aq-6-2-2'],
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
    id: 'lq-columbina-1', type: 'story', title: '奔霄颂玉轮', chapter: '哥伦比娅角色剧情',
    version: '6.3', region: 'nodkrai', order: 210, anchor: 'aq-6-3-1', duration: '约1.5小时',
    note: '海灯节后转常驻的角色剧情线，归类后续可再复核',
    characters: ['columbina'],
    prerequisites: ['aq-6-3-1'],
    steps: [{ when: 'before', label: '角色PV「存于何处」', video: 'v-columbina-pv', spoiler: true }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-nightingale-1', type: 'world', title: '夜莺之歌', chapter: '诺德卡莱探索世界任务',
    version: '6.3', region: 'nodkrai', order: 230, anchor: 'aq-6-3-1', duration: '约3小时',
    note: 'AGD 章节含「夜巡的先声」「多鲁德的长诗」「异时的流星」，是 6.3 重要探索线',
    characters: ['traveler', 'illuga'],
    prerequisites: ['aq-6-3-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-3-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-nodkrai-east-west-2', type: 'world', title: '月之东，日之西 后续', chapter: '诺德卡莱探索世界任务',
    version: '6.3', region: 'nodkrai', order: 240, anchor: 'wq-nightingale-1', duration: '约2小时',
    series: 'moon-east-west',
    note: '收录 AGD 中同线后续探索节点，如「物归原主」「寒鸦的系谱」等',
    characters: ['traveler'],
    prerequisites: ['wq-nodkrai-east-west-1'],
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
    id: 'lq-varka-1', type: 'story', title: '天狼之章', chapter: '法尔伽传说任务',
    version: '6.4', region: 'mondstadt', order: 210, anchor: 'aq-6-4-1', duration: '约1小时',
    note: '法尔伽归来主题角色任务，幕名待以正式文本复核',
    characters: ['varka'],
    prerequisites: ['aq-6-4-1'],
    steps: [{ when: 'before', label: '角色预告「骑士精神」', video: 'v-varka-demo' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-bloodstained-stele-1', type: 'world', title: '无铭染血之碑', chapter: '蒙德远征后续探索',
    version: '6.4', region: 'mondstadt', order: 230, anchor: 'lq-varka-1', duration: '约1小时',
    note: '法尔伽归乡相关世界任务，作为版本独立探索节点展示',
    characters: ['traveler', 'varka'],
    prerequisites: ['lq-varka-1'],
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
    id: 'lq-linnea-1', type: 'story', title: '飞向归羽声', chapter: '启喻鸟之章 第一幕',
    version: '6.5', region: 'nodkrai', order: 210, anchor: 'aq-6-5-1', duration: '约1小时',
    note: '莉奈娅传说任务，需要完成空月之歌第四幕',
    characters: ['linnea'],
    prerequisites: ['aq-6-5-1'],
    steps: [{ when: 'before', label: '角色预告「精准答疑，倾心追奇！」', video: 'v-linnea-demo' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-long-days-mountain-1', type: 'world', title: '山中好长日', chapter: '风息山与空之神殿探索',
    version: '6.5', region: 'mondstadt', order: 230, anchor: 'lq-linnea-1', duration: '约3小时',
    note: 'AGD 章节含「天堂」「地狱」「审判」，并解锁空之神殿，按开图探索标准列为重要世界任务',
    characters: ['traveler', 'linnea'],
    prerequisites: ['lq-linnea-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-5-pv' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'wq-silent-tower-1', type: 'world', title: '寂静之塔下的风向', chapter: '风息山探索后续',
    version: '6.5', region: 'mondstadt', order: 240, anchor: 'wq-long-days-mountain-1', duration: '约1小时',
    note: '6.5 新区域探索后续，归入重要世界任务',
    characters: ['traveler'],
    prerequisites: ['wq-long-days-mountain-1'],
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
    id: 'lq-lohen-1', type: 'story', title: '骑士之铭', chapter: '狡兔之章 第一幕',
    version: '6.6', region: 'mondstadt', order: 210, anchor: 'aq-6-6-1', duration: '约1小时',
    note: '洛恩角色任务，承接西风骑士团与空月之歌收束后的后续线',
    characters: ['lohen'],
    prerequisites: ['aq-6-6-1'],
    steps: [{ when: 'before', label: '角色预告「杰作」', video: 'v-lohen-demo' }, { when: 'play', label: '做任务' }],
  },
  {
    id: 'ev-6-7-1', type: 'event', title: '映夏！归乡？千灵节！', chapter: '空月之歌夏日版本活动',
    version: '6.7', region: 'nodkrai', order: 100, duration: '约2小时',
    anchor: 'aq-6-6-1',
    characters: ['traveler', 'paimon', 'sandrone'],
    prerequisites: ['aq-6-6-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-7-pv' }, { when: 'play', label: '做活动' }],
  },
  {
    id: 'wq-silver-gold-1', type: 'world', title: '胜过白银与精金', chapter: '月球常驻地图探索',
    version: '6.7', region: 'nodkrai', order: 210, anchor: 'ev-6-7-1', duration: '约3小时',
    note: 'AGD 章节含「欢腾浮岛」「无声剧场」「遗失宫殿」「忘忧灯塔」，对应 6.7 独立地图探索线',
    characters: ['traveler', 'sandrone'],
    prerequisites: ['ev-6-7-1'],
    steps: [{ when: 'before', label: '版本PV', video: 'v-6-7-pv' }, { when: 'play', label: '做任务' }],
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

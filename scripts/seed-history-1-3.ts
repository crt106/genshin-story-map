import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stringify } from 'yaml';

type QuestType = 'archon' | 'story' | 'world' | 'event';

interface VersionSeed {
  id: string;
  name: string;
  chapter: string;
  region: string;
  releaseDate: string;
}

interface CharacterSeed {
  id: string;
  name: string;
  region: string;
  bio: string;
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
  characters?: string[];
  prerequisites?: string[];
  series?: string;
}

const versions: VersionSeed[] = [
  { id: '1.0', name: '捕风的异乡人', chapter: '序章·第一幕~第三幕 / 第一章·第一幕~第二幕', region: 'mondstadt-liyue', releaseDate: '2020-09-28' },
  { id: '1.1', name: '迫近的客星', chapter: '第一章·第三幕', region: 'liyue', releaseDate: '2020-11-11' },
  { id: '1.2', name: '白垩与黑龙', chapter: '龙脊雪山', region: 'mondstadt', releaseDate: '2020-12-23' },
  { id: '1.3', name: '明霄升海平', chapter: '璃月后日谈', region: 'liyue', releaseDate: '2021-02-03' },
  { id: '1.4', name: '风花的邀约', chapter: '第一章·第四幕', region: 'mondstadt', releaseDate: '2021-03-17' },
  { id: '1.5', name: '玉扉绕尘歌', chapter: '若陀龙王 / 尘歌壶', region: 'liyue', releaseDate: '2021-04-28' },
  { id: '1.6', name: '盛夏！海岛？大冒险！', chapter: '金苹果群岛', region: 'mondstadt', releaseDate: '2021-06-09' },
  { id: '2.0', name: '不动鸣神，泡影断灭', chapter: '第二章·第一幕~第二幕', region: 'inazuma', releaseDate: '2021-07-21' },
  { id: '2.1', name: '韶光抚月，天下人间', chapter: '第二章·第三幕', region: 'inazuma', releaseDate: '2021-09-01' },
  { id: '2.2', name: '雾海悬谜境', chapter: '鹤观', region: 'inazuma', releaseDate: '2021-10-13' },
  { id: '2.3', name: '皑尘与雪影', chapter: '雪山再访', region: 'mondstadt-inazuma', releaseDate: '2021-11-24' },
  { id: '2.4', name: '飞彩镌流年', chapter: '间章·第一幕 / 渊下宫', region: 'liyue-inazuma', releaseDate: '2022-01-05' },
  { id: '2.5', name: '薄樱初绽时', chapter: '雷电将军后日谈', region: 'inazuma', releaseDate: '2022-02-16' },
  { id: '2.6', name: '流风眷堇庭', chapter: '第二章·第四幕 / 层岩巨渊', region: 'liyue-inazuma', releaseDate: '2022-03-30' },
  { id: '2.7', name: '荒梦藏虞渊', chapter: '间章·第二幕', region: 'liyue', releaseDate: '2022-05-31' },
  { id: '2.8', name: '仲夏！幻夜？奇想曲！', chapter: '金苹果群岛再临', region: 'mondstadt-inazuma', releaseDate: '2022-07-13' },
  { id: '3.0', name: '千朵玫瑰带来的黎明', chapter: '第三章·第一幕~第二幕', region: 'sumeru', releaseDate: '2022-08-24' },
  { id: '3.1', name: '赤土之王与三朝圣者', chapter: '第三章·第三幕~第四幕', region: 'sumeru', releaseDate: '2022-09-28' },
  { id: '3.2', name: '虚空鼓动，劫火高扬', chapter: '第三章·第五幕', region: 'sumeru', releaseDate: '2022-11-02' },
  { id: '3.3', name: '六入尽明，诸相皆无', chapter: '间章·第三幕', region: 'sumeru', releaseDate: '2022-12-07' },
  { id: '3.4', name: '磬弦奏华夜', chapter: '须弥沙漠后续', region: 'liyue-sumeru', releaseDate: '2023-01-18' },
  { id: '3.5', name: '风花的呼吸', chapter: '第三章·第六幕', region: 'mondstadt-sumeru', releaseDate: '2023-03-01' },
  { id: '3.6', name: '盛典与慧业', chapter: '佑灵砾漠 / 学院庆典', region: 'sumeru', releaseDate: '2023-04-12' },
  { id: '3.7', name: '决斗！召唤之巅！', chapter: '七圣召唤巡回赛', region: 'teyvat', releaseDate: '2023-05-24' },
  { id: '3.8', name: '清夏！乐园？大秘境！', chapter: '琉形蜃境', region: 'mondstadt-sumeru', releaseDate: '2023-07-05' },
];

const characters: CharacterSeed[] = [
  { id: 'traveler', name: '旅行者', region: 'outlander', bio: '从世界之外漂流而来的旅人，正在七国寻找血亲。' },
  { id: 'paimon', name: '派蒙', region: 'teyvat', bio: '旅行者的向导与伙伴。' },
  { id: 'amber', name: '安柏', region: 'mondstadt', bio: '蒙德西风骑士团侦察骑士。' },
  { id: 'kaeya', name: '凯亚', region: 'mondstadt', bio: '西风骑士团骑兵队长，身世与坎瑞亚相关。' },
  { id: 'lisa', name: '丽莎', region: 'mondstadt', bio: '西风骑士团图书管理员，须弥教令院旧日才女。' },
  { id: 'jean', name: '琴', region: 'mondstadt', bio: '西风骑士团代理团长。' },
  { id: 'diluc', name: '迪卢克', region: 'mondstadt', bio: '晨曦酒庄主人，暗中守护蒙德。' },
  { id: 'venti', name: '温迪', region: 'mondstadt', bio: '吟游诗人，真实身份为风神巴巴托斯。' },
  { id: 'klee', name: '可莉', region: 'mondstadt', bio: '西风骑士团火花骑士，热爱爆炸的小小冒险家。' },
  { id: 'albedo', name: '阿贝多', region: 'mondstadt', bio: '西风骑士团首席炼金术士，白垩之子。' },
  { id: 'razor', name: '雷泽', region: 'mondstadt', bio: '在奔狼领长大的少年。' },
  { id: 'bennett', name: '班尼特', region: 'mondstadt', bio: '冒险家协会「班尼冒险团」团长。' },
  { id: 'fischl', name: '菲谢尔', region: 'mondstadt', bio: '自称断罪之皇女的冒险家。' },
  { id: 'sucrose', name: '砂糖', region: 'mondstadt', bio: '生物炼金方向的研究者，阿贝多的助手。' },
  { id: 'noelle', name: '诺艾尔', region: 'mondstadt', bio: '西风骑士团女仆，梦想成为骑士。' },
  { id: 'barbara', name: '芭芭拉', region: 'mondstadt', bio: '西风教会祈礼牧师，蒙德的闪耀偶像。' },
  { id: 'mona', name: '莫娜', region: 'mondstadt', bio: '占星术士，追寻命运与星空的真相。' },
  { id: 'diona', name: '迪奥娜', region: 'mondstadt', bio: '猫尾酒馆调酒师，讨厌酒却擅长调酒。' },
  { id: 'xiangling', name: '香菱', region: 'liyue', bio: '万民堂年轻厨师，热衷探索新菜式。' },
  { id: 'xingqiu', name: '行秋', region: 'liyue', bio: '飞云商会二少爷，古华派弟子。' },
  { id: 'beidou', name: '北斗', region: 'liyue', bio: '南十字船队大姐头。' },
  { id: 'ningguang', name: '凝光', region: 'liyue', bio: '璃月七星中的天权星。' },
  { id: 'qiqi', name: '七七', region: 'liyue', bio: '不卜庐采药姑娘，因仙缘成为僵尸。' },
  { id: 'keqing', name: '刻晴', region: 'liyue', bio: '璃月七星中的玉衡星。' },
  { id: 'chongyun', name: '重云', region: 'liyue', bio: '纯阳之体的驱邪方士。' },
  { id: 'tartaglia', name: '达达利亚', region: 'snezhnaya', bio: '愚人众执行官第十一席「公子」。' },
  { id: 'zhongli', name: '钟离', region: 'liyue', bio: '往生堂客卿，真实身份为岩神摩拉克斯。' },
  { id: 'xinyan', name: '辛焱', region: 'liyue', bio: '璃月摇滚乐手。' },
  { id: 'ganyu', name: '甘雨', region: 'liyue', bio: '月海亭秘书，半仙之身。' },
  { id: 'xiao', name: '魈', region: 'liyue', bio: '守护璃月的降魔大圣。' },
  { id: 'hu-tao', name: '胡桃', region: 'liyue', bio: '往生堂第七十七代堂主。' },
  { id: 'rosaria', name: '罗莎莉亚', region: 'mondstadt', bio: '西风教会修女，行事冷峻。' },
  { id: 'yanfei', name: '烟绯', region: 'liyue', bio: '熟悉璃月律法的半仙法律专家。' },
  { id: 'eula', name: '优菈', region: 'mondstadt', bio: '浪花骑士，劳伦斯家族后裔。' },
  { id: 'kazuha', name: '枫原万叶', region: 'inazuma', bio: '漂泊于南十字船队的稻妻浪人武士。' },
  { id: 'ayaka', name: '神里绫华', region: 'inazuma', bio: '社奉行神里家的白鹭公主。' },
  { id: 'yoimiya', name: '宵宫', region: 'inazuma', bio: '长野原烟花店店主。' },
  { id: 'sayu', name: '早柚', region: 'inazuma', bio: '终末番忍者，总想着长高。' },
  { id: 'raiden-shogun', name: '雷电将军', region: 'inazuma', bio: '稻妻幕府将军，雷神巴尔泽布的人偶之身。' },
  { id: 'kujou-sara', name: '九条裟罗', region: 'inazuma', bio: '天领奉行大将，忠于雷电将军。' },
  { id: 'kokomi', name: '珊瑚宫心海', region: 'inazuma', bio: '海祇岛现人神巫女。' },
  { id: 'thoma', name: '托马', region: 'inazuma', bio: '神里家的家政官。' },
  { id: 'itto', name: '荒泷一斗', region: 'inazuma', bio: '荒泷派初代目头领。' },
  { id: 'gorou', name: '五郎', region: 'inazuma', bio: '海祇岛军大将。' },
  { id: 'shenhe', name: '申鹤', region: 'liyue', bio: '由仙人抚养长大的驱邪世家后人。' },
  { id: 'yunjin', name: '云堇', region: 'liyue', bio: '云翰社当家，璃月戏曲名角。' },
  { id: 'yae-miko', name: '八重神子', region: 'inazuma', bio: '鸣神大社宫司，八重堂总编。' },
  { id: 'ayato', name: '神里绫人', region: 'inazuma', bio: '社奉行神里家家主。' },
  { id: 'yelan', name: '夜兰', region: 'liyue', bio: '活跃于璃月暗线的神秘情报人员。' },
  { id: 'kuki-shinobu', name: '久岐忍', region: 'inazuma', bio: '荒泷派副手。' },
  { id: 'heizou', name: '鹿野院平藏', region: 'inazuma', bio: '天领奉行侦探。' },
  { id: 'tighnari', name: '提纳里', region: 'sumeru', bio: '道成林巡林官，生论派学者。' },
  { id: 'collei', name: '柯莱', region: 'sumeru', bio: '化城郭见习巡林员。' },
  { id: 'dori', name: '多莉', region: 'sumeru', bio: '神出鬼没的须弥商人。' },
  { id: 'candace', name: '坎蒂丝', region: 'sumeru', bio: '阿如村守护者。' },
  { id: 'nahida', name: '纳西妲', region: 'sumeru', bio: '小吉祥草王，须弥的草神。' },
  { id: 'layla', name: '莱依拉', region: 'sumeru', bio: '梨多梵谛学院学生，长期被睡眠问题困扰。' },
  { id: 'faruzan', name: '珐露珊', region: 'sumeru', bio: '知论派前辈学者，机关术专家。' },
  { id: 'alhaitham', name: '艾尔海森', region: 'sumeru', bio: '须弥教令院书记官。' },
  { id: 'yaoyao', name: '瑶瑶', region: 'liyue', bio: '歌尘浪市真君的弟子，活泼善良。' },
  { id: 'dehya', name: '迪希雅', region: 'sumeru', bio: '沙漠佣兵「炽鬃之狮」。' },
  { id: 'mika', name: '米卡', region: 'mondstadt', bio: '西风骑士团前进测绘员。' },
  { id: 'baizhu', name: '白术', region: 'liyue', bio: '不卜庐主人，长生相伴。' },
  { id: 'kaveh', name: '卡维', region: 'sumeru', bio: '妙论派建筑师，卡萨扎莱宫设计者。' },
];

const quests: QuestSeed[] = [
  { id: 'aq-1-0-1', type: 'archon', title: '捕风的异乡人', chapter: '序章 第一幕', version: '1.0', region: 'mondstadt', order: 100, duration: '约2.5小时', characters: ['traveler', 'paimon', 'amber', 'kaeya', 'lisa', 'jean', 'venti'] },
  { id: 'aq-1-0-2', type: 'archon', title: '为了没有眼泪的明天', chapter: '序章 第二幕', version: '1.0', region: 'mondstadt', order: 110, duration: '约2.5小时', characters: ['traveler', 'paimon', 'diluc', 'jean', 'venti'], prerequisites: ['aq-1-0-1'] },
  { id: 'aq-1-0-3', type: 'archon', title: '巨龙与自由之歌', chapter: '序章 第三幕', version: '1.0', region: 'mondstadt', order: 120, duration: '约3小时', characters: ['traveler', 'paimon', 'diluc', 'jean', 'venti'], prerequisites: ['aq-1-0-2'] },
  { id: 'aq-1-0-4', type: 'archon', title: '浮世浮生千岩间', chapter: '第一章 第一幕', version: '1.0', region: 'liyue', order: 130, duration: '约3小时', characters: ['traveler', 'paimon', 'zhongli', 'tartaglia', 'ningguang', 'keqing'], prerequisites: ['aq-1-0-3'] },
  { id: 'aq-1-0-5', type: 'archon', title: '辞行久远之躯', chapter: '第一章 第二幕', version: '1.0', region: 'liyue', order: 140, duration: '约3小时', characters: ['traveler', 'paimon', 'zhongli', 'tartaglia'], prerequisites: ['aq-1-0-4'] },
  { id: 'lq-amber-1', type: 'story', title: '风、勇气和翅膀', chapter: '小兔之章 第一幕', version: '1.0', region: 'mondstadt', order: 210, anchor: 'aq-1-0-1', duration: '约40分钟', characters: ['amber'] },
  { id: 'lq-kaeya-1', type: 'story', title: '海盗秘宝', chapter: '孔雀羽之章 第一幕', version: '1.0', region: 'mondstadt', order: 220, anchor: 'aq-1-0-1', duration: '约45分钟', characters: ['kaeya'] },
  { id: 'lq-lisa-1', type: 'story', title: '麻烦的工作', chapter: '沙漏之章 第一幕', version: '1.0', region: 'mondstadt', order: 230, anchor: 'aq-1-0-1', duration: '约45分钟', characters: ['lisa'] },
  { id: 'lq-diluc-1', type: 'story', title: '暗夜英雄的不在场证明', chapter: '夜枭之章 第一幕', version: '1.0', region: 'mondstadt', order: 240, anchor: 'aq-1-0-2', duration: '约1小时', characters: ['diluc'] },
  { id: 'lq-razor-1', type: 'story', title: '卢皮卡的意义', chapter: '小狼之章 第一幕', version: '1.0', region: 'mondstadt', order: 250, anchor: 'aq-1-0-3', duration: '约1小时', characters: ['razor'] },
  { id: 'lq-klee-1', type: 'story', title: '真正的宝物', chapter: '四叶草之章 第一幕', version: '1.0', region: 'mondstadt', order: 260, anchor: 'aq-1-0-3', duration: '约1小时', characters: ['klee', 'jean'] },
  { id: 'lq-venti-1', type: 'story', title: '若你困于无风之地', chapter: '歌仙之章 第一幕', version: '1.0', region: 'mondstadt', order: 270, anchor: 'aq-1-0-3', duration: '约1小时', characters: ['venti'] },
  { id: 'lq-mona-1', type: 'story', title: '在此世的星空之外', chapter: '映天之章 第一幕', version: '1.0', region: 'mondstadt', order: 280, anchor: 'aq-1-0-3', duration: '约1小时', characters: ['mona', 'klee'] },
  { id: 'lq-xiangling-1', type: 'story', title: '蒙德食遇之旅', chapter: '长杓之章 第一幕', version: '1.0', region: 'liyue', order: 290, anchor: 'aq-1-0-4', duration: '约1小时', characters: ['xiangling'] },
  { id: 'lq-xingqiu-1', type: 'story', title: '江湖不问出处', chapter: '锦织之章 第一幕', version: '1.0', region: 'liyue', order: 300, anchor: 'aq-1-0-4', duration: '约1小时', characters: ['xingqiu'] },

  { id: 'aq-1-1-1', type: 'archon', title: '迫近的客星', chapter: '第一章 第三幕', version: '1.1', region: 'liyue', order: 100, duration: '约4小时', characters: ['traveler', 'paimon', 'zhongli', 'tartaglia', 'ningguang', 'keqing', 'xiao', 'ganyu'], prerequisites: ['aq-1-0-5'] },
  { id: 'lq-tartaglia-1', type: 'story', title: '独眼小宝总动员', chapter: '鲸天之章 第一幕', version: '1.1', region: 'liyue', order: 210, anchor: 'aq-1-1-1', duration: '约1.5小时', characters: ['tartaglia'] },
  { id: 'lq-zhongli-1', type: 'story', title: '盐花', chapter: '古闻之章 第一幕', version: '1.1', region: 'liyue', order: 220, anchor: 'aq-1-1-1', duration: '约1.5小时', characters: ['zhongli'] },
  { id: 'ev-1-1-1', type: 'event', title: '未归的熄星', chapter: '版本限时活动', version: '1.1', region: 'mondstadt-liyue', order: 310, anchor: 'aq-1-1-1', note: '限时活动，涉及散兵早期登场与星空伏笔。', characters: ['fischl', 'mona', 'wanderer'] },

  { id: 'lq-albedo-1', type: 'story', title: '旅行者观察报告', chapter: '白垩之章 第一幕', version: '1.2', region: 'mondstadt', order: 110, duration: '约1.5小时', characters: ['albedo', 'sucrose'] },
  { id: 'wq-dragonspine-1', type: 'world', title: '山中之物', chapter: '龙脊雪山核心世界任务', version: '1.2', region: 'mondstadt', order: 210, anchor: 'lq-albedo-1', duration: '约2小时', characters: ['albedo'], series: 'dragonspine' },
  { id: 'ev-1-2-1', type: 'event', title: '白垩与黑龙', chapter: '版本限时活动', version: '1.2', region: 'mondstadt', order: 310, anchor: 'lq-albedo-1', note: '限时活动，龙脊雪山与杜林相关剧情。', characters: ['albedo', 'sucrose'] },

  { id: 'lq-xiao-1', type: 'story', title: '槐柯胡蝶，傩佑之梦', chapter: '金翅鹏王之章 第一幕', version: '1.3', region: 'liyue', order: 110, duration: '约1.5小时', characters: ['xiao'], prerequisites: ['aq-1-1-1'] },
  { id: 'wq-dainsleif-1', type: 'world', title: '拾枝者·戴因斯雷布', chapter: '第一章 第四幕·报幕·戴因斯雷布', version: '1.3', region: 'mondstadt', order: 210, anchor: 'lq-xiao-1', duration: '约1小时', note: '建议在第一章第三幕后游玩，是后续坎瑞亚主线的入口。', characters: ['dainsleif'], series: 'dainsleif' },
  { id: 'ev-1-3-1', type: 'event', title: '海灯节', chapter: '明霄升海平', version: '1.3', region: 'liyue', order: 310, anchor: 'lq-xiao-1', characters: ['xiao', 'keqing', 'xiangling', 'ningguang'] },

  { id: 'aq-1-4-1', type: 'archon', title: '我们终将重逢', chapter: '第一章 第四幕', version: '1.4', region: 'mondstadt-liyue', order: 100, duration: '约2小时', characters: ['traveler', 'paimon', 'dainsleif'], prerequisites: ['aq-1-1-1', 'wq-dainsleif-1'], series: 'dainsleif' },
  { id: 'ev-1-4-1', type: 'event', title: '风花节', chapter: '风花的邀约', version: '1.4', region: 'mondstadt', order: 210, anchor: 'aq-1-4-1', characters: ['venti', 'jean', 'kaeya', 'rosaria'] },

  { id: 'lq-zhongli-2', type: 'story', title: '匪石', chapter: '古闻之章 第二幕', version: '1.5', region: 'liyue', order: 110, duration: '约1.5小时', characters: ['zhongli'], prerequisites: ['lq-zhongli-1'] },
  { id: 'lq-eula-1', type: 'story', title: '浪花不再归海', chapter: '浪沫之章 第一幕', version: '1.5', region: 'mondstadt', order: 210, anchor: 'lq-zhongli-2', duration: '约1.5小时', characters: ['eula', 'amber'] },
  { id: 'wq-serenitea-1', type: 'world', title: '翠石砌玉壶', chapter: '尘歌壶开启任务', version: '1.5', region: 'liyue', order: 310, anchor: 'lq-zhongli-2', characters: ['yanfei', 'madame-ping'] },

  { id: 'ev-1-6-1', type: 'event', title: '盛夏！海岛？大冒险！', chapter: '金苹果群岛', version: '1.6', region: 'mondstadt', order: 110, duration: '约2小时', characters: ['klee', 'jean', 'barbara', 'kaeya', 'diluc', 'albedo'] },
  { id: 'aq-1-6-1', type: 'archon', title: '振袖秋风问红叶', chapter: '第二章 序幕', version: '1.6', region: 'liyue-inazuma', order: 210, duration: '约1.5小时', characters: ['kazuha', 'beidou'], prerequisites: ['aq-1-4-1'] },

  { id: 'aq-2-0-1', type: 'archon', title: '不动鸣神，恒常乐土', chapter: '第二章 第一幕', version: '2.0', region: 'inazuma', order: 100, duration: '约4小时', characters: ['traveler', 'paimon', 'ayaka', 'thoma', 'yoimiya', 'raiden-shogun'], prerequisites: ['aq-1-6-1'] },
  { id: 'aq-2-0-2', type: 'archon', title: '无念无想，泡影断灭', chapter: '第二章 第二幕', version: '2.0', region: 'inazuma', order: 110, duration: '约3小时', characters: ['traveler', 'paimon', 'raiden-shogun', 'thoma', 'yoimiya'], prerequisites: ['aq-2-0-1'] },
  { id: 'lq-ayaka-1', type: 'story', title: '鹤与白兔的诉说', chapter: '雪鹤之章 第一幕', version: '2.0', region: 'inazuma', order: 210, anchor: 'aq-2-0-1', duration: '约1.5小时', characters: ['ayaka', 'thoma'] },
  { id: 'lq-yoimiya-1', type: 'story', title: '如梦如电的隽永', chapter: '琉金之章 第一幕', version: '2.0', region: 'inazuma', order: 220, anchor: 'aq-2-0-1', duration: '约1.5小时', characters: ['yoimiya'] },
  { id: 'wq-sacred-sakura-1', type: 'world', title: '神樱大祓', chapter: '鸣神岛核心世界任务', version: '2.0', region: 'inazuma', order: 310, anchor: 'aq-2-0-1', duration: '约3小时', characters: ['traveler'], series: 'inazuma-world' },
  { id: 'wq-tatara-1', type: 'world', title: '踏鞴物语', chapter: '神无冢核心世界任务', version: '2.0', region: 'inazuma', order: 320, anchor: 'aq-2-0-2', duration: '约2小时', characters: ['traveler'], series: 'inazuma-world' },

  { id: 'aq-2-1-1', type: 'archon', title: '千手百眼，天下人间', chapter: '第二章 第三幕', version: '2.1', region: 'inazuma', order: 100, duration: '约4小时', characters: ['traveler', 'paimon', 'raiden-shogun', 'yae-miko', 'kokomi', 'kujou-sara', 'kazuha'], prerequisites: ['aq-2-0-2'] },
  { id: 'lq-raiden-1', type: 'story', title: '影照浮世风流', chapter: '天下人之章 第一幕', version: '2.1', region: 'inazuma', order: 210, anchor: 'aq-2-1-1', duration: '约1.5小时', characters: ['raiden-shogun', 'yae-miko'] },
  { id: 'lq-kokomi-1', type: 'story', title: '兵戈梦去，春草如茵', chapter: '眠龙之章 第一幕', version: '2.1', region: 'inazuma', order: 220, anchor: 'aq-2-1-1', duration: '约1.5小时', characters: ['kokomi', 'gorou'] },
  { id: 'ev-2-1-1', type: 'event', title: '韶光抚月', chapter: '逐月节', version: '2.1', region: 'liyue', order: 310, anchor: 'aq-2-1-1', characters: ['xiangling', 'keqing', 'ningguang'] },

  { id: 'wq-tsurumi-1', type: 'world', title: '雾海纪行', chapter: '鹤观核心世界任务', version: '2.2', region: 'inazuma', order: 110, duration: '约4小时', characters: ['traveler'] },
  { id: 'ev-2-2-1', type: 'event', title: '谜境悬兵', chapter: '版本限时活动', version: '2.2', region: 'inazuma', order: 210, anchor: 'wq-tsurumi-1', characters: ['tartaglia', 'xinyan', 'kujou-sara'] },

  { id: 'lq-itto-1', type: 'story', title: '赤金魂', chapter: '天牛之章 第一幕', version: '2.3', region: 'inazuma', order: 110, duration: '约1.5小时', characters: ['itto', 'gorou'] },
  { id: 'ev-2-3-1', type: 'event', title: '皑尘与雪影', chapter: '龙脊雪山活动', version: '2.3', region: 'mondstadt', order: 210, anchor: 'lq-itto-1', characters: ['albedo', 'eula', 'amber', 'bennett'], series: 'dragonspine' },

  { id: 'aq-2-4-1', type: 'archon', title: '风起鹤归', chapter: '间章 第一幕', version: '2.4', region: 'liyue', order: 100, duration: '约2.5小时', characters: ['traveler', 'paimon', 'shenhe', 'yunjin', 'ningguang', 'beidou'], prerequisites: ['aq-1-1-1'] },
  { id: 'wq-enkanomiya-1', type: 'world', title: '白夜国晨昏记', chapter: '渊下宫核心世界任务', version: '2.4', region: 'inazuma', order: 210, anchor: 'aq-2-4-1', duration: '约4小时', characters: ['traveler'], series: 'enkanomiya' },
  { id: 'ev-2-4-1', type: 'event', title: '飞彩镌流年', chapter: '海灯节', version: '2.4', region: 'liyue', order: 310, anchor: 'aq-2-4-1', characters: ['keqing', 'ningguang', 'shenhe', 'yunjin'] },

  { id: 'lq-raiden-2', type: 'story', title: '须臾百梦', chapter: '天下人之章 第二幕', version: '2.5', region: 'inazuma', order: 110, duration: '约2小时', characters: ['raiden-shogun', 'yae-miko'], prerequisites: ['lq-raiden-1'] },
  { id: 'lq-yae-1', type: 'story', title: '鸣神御祓祈愿祭', chapter: '仙狐之章 第一幕', version: '2.5', region: 'inazuma', order: 210, anchor: 'lq-raiden-2', duration: '约1.5小时', characters: ['yae-miko'] },
  { id: 'ev-2-5-1', type: 'event', title: '三界路飨祭', chapter: '渊下宫限时活动', version: '2.5', region: 'inazuma', order: 310, anchor: 'lq-raiden-2', characters: ['kokomi', 'traveler'], series: 'enkanomiya' },

  { id: 'aq-2-6-1', type: 'archon', title: '回响渊底的安魂曲', chapter: '第二章 第四幕', version: '2.6', region: 'liyue', order: 100, duration: '约2.5小时', characters: ['traveler', 'paimon', 'dainsleif'], prerequisites: ['aq-1-4-1'], series: 'dainsleif' },
  { id: 'lq-ayato-1', type: 'story', title: '梧桐一叶落', chapter: '神守柏之章 第一幕', version: '2.6', region: 'inazuma', order: 210, anchor: 'aq-2-6-1', duration: '约1.5小时', characters: ['ayato', 'ayaka', 'thoma'] },
  { id: 'wq-chasm-1', type: 'world', title: '层岩巨渊深游记', chapter: '层岩巨渊核心世界任务', version: '2.6', region: 'liyue', order: 310, anchor: 'aq-2-6-1', duration: '约4小时', characters: ['traveler'] },
  { id: 'ev-2-6-1', type: 'event', title: '堇庭华彩', chapter: '光华容彩祭', version: '2.6', region: 'inazuma', order: 410, anchor: 'lq-ayato-1', characters: ['ayato', 'ayaka', 'kazuha', 'albedo', 'xingqiu', 'venti'] },

  { id: 'aq-2-7-1', type: 'archon', title: '危途疑踪', chapter: '间章 第二幕', version: '2.7', region: 'liyue', order: 100, duration: '约3小时', characters: ['traveler', 'paimon', 'xiao', 'yelan', 'itto', 'kuki-shinobu', 'yanfei'], prerequisites: ['wq-chasm-1'] },
  { id: 'lq-yelan-1', type: 'story', title: '棋生断处', chapter: '幽客之章 第一幕', version: '2.7', region: 'liyue', order: 210, anchor: 'aq-2-7-1', duration: '约1.5小时', characters: ['yelan'] },

  { id: 'lq-kazuha-1', type: 'story', title: '陌野不识故人', chapter: '枫红之章 第一幕', version: '2.8', region: 'inazuma', order: 110, duration: '约1.5小时', characters: ['kazuha'], prerequisites: ['aq-2-1-1'] },
  { id: 'ev-2-8-1', type: 'event', title: '远海诗夏游纪', chapter: '金苹果群岛再临', version: '2.8', region: 'mondstadt-inazuma', order: 210, anchor: 'lq-kazuha-1', duration: '约3小时', characters: ['kazuha', 'fischl', 'mona', 'xinyan', 'venti'] },

  { id: 'aq-3-0-1', type: 'archon', title: '穿越烟帷与暗林', chapter: '第三章 第一幕', version: '3.0', region: 'sumeru', order: 100, duration: '约4小时', characters: ['traveler', 'paimon', 'tighnari', 'collei', 'alhaitham', 'nilou', 'nahida'], prerequisites: ['aq-2-1-1'] },
  { id: 'aq-3-0-2', type: 'archon', title: '千朵玫瑰带来的黎明', chapter: '第三章 第二幕', version: '3.0', region: 'sumeru', order: 110, duration: '约3.5小时', characters: ['traveler', 'paimon', 'nilou', 'nahida', 'dehya'], prerequisites: ['aq-3-0-1'] },
  { id: 'lq-tighnari-1', type: 'story', title: '没有答案的课题', chapter: '郭狐之章 第一幕', version: '3.0', region: 'sumeru', order: 210, anchor: 'aq-3-0-1', duration: '约1.5小时', characters: ['tighnari', 'collei'] },
  { id: 'wq-aranyaka-1', type: 'world', title: '森林书', chapter: '须弥雨林核心世界任务', version: '3.0', region: 'sumeru', order: 310, anchor: 'aq-3-0-2', duration: '约8小时', characters: ['traveler'] },

  { id: 'aq-3-1-1', type: 'archon', title: '迷梦与空幻与欺骗', chapter: '第三章 第三幕', version: '3.1', region: 'sumeru', order: 100, duration: '约3小时', characters: ['traveler', 'paimon', 'cyno', 'alhaitham', 'dehya', 'candace', 'nahida'], prerequisites: ['aq-3-0-2'] },
  { id: 'aq-3-1-2', type: 'archon', title: '赤土之王与三朝圣者', chapter: '第三章 第四幕', version: '3.1', region: 'sumeru', order: 110, duration: '约3小时', characters: ['traveler', 'paimon', 'cyno', 'alhaitham', 'dehya', 'candace', 'nahida'], prerequisites: ['aq-3-1-1'] },
  { id: 'lq-cyno-1', type: 'story', title: '沉沙归寂', chapter: '金狼之章 第一幕', version: '3.1', region: 'sumeru', order: 210, anchor: 'aq-3-1-1', duration: '约1.5小时', characters: ['cyno'] },
  { id: 'lq-nilou-1', type: 'story', title: '致智慧者', chapter: '睡莲之章 第一幕', version: '3.1', region: 'sumeru', order: 220, anchor: 'aq-3-1-2', duration: '约1.5小时', characters: ['nilou'] },
  { id: 'wq-golden-slumber-1', type: 'world', title: '黄金梦乡', chapter: '须弥沙漠核心世界任务', version: '3.1', region: 'sumeru', order: 310, anchor: 'aq-3-1-2', duration: '约4小时', characters: ['traveler'], series: 'desert-jeht' },

  { id: 'aq-3-2-1', type: 'archon', title: '虚空鼓动，劫火高扬', chapter: '第三章 第五幕', version: '3.2', region: 'sumeru', order: 100, duration: '约4小时', characters: ['traveler', 'paimon', 'nahida', 'cyno', 'alhaitham', 'dehya', 'nilou', 'wanderer'], prerequisites: ['aq-3-1-2'] },
  { id: 'lq-nahida-1', type: 'story', title: '余温', chapter: '智慧主之章 第一幕', version: '3.2', region: 'sumeru', order: 210, anchor: 'aq-3-2-1', duration: '约1.5小时', characters: ['nahida'] },
  { id: 'ev-3-2-1', type: 'event', title: '智巧灵蕈大竞逐', chapter: '版本限时活动', version: '3.2', region: 'sumeru', order: 310, anchor: 'aq-3-2-1', characters: ['layla', 'dori', 'yae-miko'] },

  { id: 'aq-3-3-1', type: 'archon', title: '倾落伽蓝', chapter: '间章 第三幕', version: '3.3', region: 'sumeru', order: 100, duration: '约2.5小时', characters: ['traveler', 'paimon', 'nahida', 'wanderer'], prerequisites: ['aq-3-2-1'] },
  { id: 'ev-3-3-1', type: 'event', title: '秋津森夜试胆会', chapter: '版本限时活动', version: '3.3', region: 'inazuma', order: 210, anchor: 'aq-3-3-1', characters: ['itto', 'heizou', 'ayaka', 'yoimiya'] },

  { id: 'lq-alhaitham-1', type: 'story', title: '乌合的虚像', chapter: '天隼之章 第一幕', version: '3.4', region: 'sumeru', order: 110, duration: '约1.5小时', characters: ['alhaitham', 'kaveh'] },
  { id: 'wq-dirge-bilqis-1', type: 'world', title: '比勒琪丝的哀歌', chapter: '须弥沙漠核心世界任务', version: '3.4', region: 'sumeru', order: 210, anchor: 'lq-alhaitham-1', duration: '约5小时', characters: ['traveler'], series: 'desert-jeht', prerequisites: ['wq-golden-slumber-1'] },
  { id: 'ev-3-4-1', type: 'event', title: '磬弦奏华夜', chapter: '海灯节', version: '3.4', region: 'liyue', order: 310, anchor: 'lq-alhaitham-1', characters: ['yaoyao', 'yunjin', 'xinyan', 'hu-tao', 'venti'] },

  { id: 'aq-3-5-1', type: 'archon', title: '卡利贝尔', chapter: '第三章 第六幕', version: '3.5', region: 'sumeru', order: 100, duration: '约2小时', characters: ['traveler', 'paimon', 'dainsleif', 'kaeya'], prerequisites: ['aq-3-2-1'], series: 'dainsleif' },
  { id: 'lq-dehya-1', type: 'story', title: '狮之血', chapter: '蝎尾鬃狮之章 第一幕', version: '3.5', region: 'sumeru', order: 210, anchor: 'aq-3-5-1', duration: '约1.5小时', characters: ['dehya', 'dunyarzad'] },
  { id: 'ev-3-5-1', type: 'event', title: '风花的呼吸', chapter: '风花节', version: '3.5', region: 'mondstadt', order: 310, anchor: 'aq-3-5-1', characters: ['collei', 'sucrose', 'tighnari', 'cyno', 'mika'] },

  { id: 'lq-nahida-2', type: 'story', title: '归乡', chapter: '智慧主之章 第二幕', version: '3.6', region: 'sumeru', order: 110, duration: '约1.5小时', characters: ['nahida'], prerequisites: ['lq-nahida-1'] },
  { id: 'wq-khvarena-1', type: 'world', title: '善恶的赫瓦雷纳', chapter: '佑灵砾漠核心世界任务', version: '3.6', region: 'sumeru', order: 210, anchor: 'lq-nahida-2', duration: '约5小时', characters: ['traveler'] },
  { id: 'lq-baizhu-1', type: 'story', title: '医心', chapter: '悬壶之章 第一幕', version: '3.6', region: 'liyue', order: 310, anchor: 'lq-nahida-2', duration: '约1.5小时', characters: ['baizhu', 'qiqi', 'hu-tao'] },
  { id: 'ev-3-6-1', type: 'event', title: '盛典与慧业', chapter: '学院庆典', version: '3.6', region: 'sumeru', order: 410, anchor: 'lq-nahida-2', characters: ['kaveh', 'faruzan', 'layla', 'tighnari', 'cyno'] },

  { id: 'lq-yoimiya-2', type: 'story', title: '拾星之旅', chapter: '琉金之章 第二幕', version: '3.7', region: 'sumeru-inazuma', order: 110, duration: '约1.5小时', characters: ['yoimiya'], prerequisites: ['lq-yoimiya-1'] },
  { id: 'ev-3-7-1', type: 'event', title: '决斗！召唤之巅！', chapter: '七圣召唤巡回赛', version: '3.7', region: 'teyvat', order: 210, anchor: 'lq-yoimiya-2', duration: '约2.5小时', characters: ['charlotte', 'kazuha', 'kokomi', 'itto', 'cyno'] },

  { id: 'ev-3-8-1', type: 'event', title: '清夏！乐园？大秘境！', chapter: '琉形蜃境', version: '3.8', region: 'sumeru-mondstadt', order: 110, duration: '约3小时', characters: ['klee', 'kaeya', 'eula', 'collei', 'kokomi'] },
  { id: 'lq-kaeya-2', type: 'story', title: '鬼话与甜酒', chapter: '邀约事件 凯亚 第一幕', version: '3.8', region: 'mondstadt-sumeru', order: 210, anchor: 'ev-3-8-1', duration: '约1小时', characters: ['kaeya'] },
];

function writeYamlIfMissing(dir: string, id: string, data: unknown): 'written' | 'skipped' {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${id}.yaml`);
  if (existsSync(path)) return 'skipped';
  writeFileSync(path, stringify(data, { lineWidth: 0 }), 'utf8');
  return 'written';
}

let written = 0;
let skipped = 0;
for (const v of versions) {
  const { id, ...data } = v;
  const res = writeYamlIfMissing('content/versions', id, { ...data, pv: [], characterDemos: [] });
  res === 'written' ? written++ : skipped++;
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
    steps: [{ when: 'play', label: '做任务' }],
  };
  const res = writeYamlIfMissing('content/quests', id, normalized);
  res === 'written' ? written++ : skipped++;
}

console.log(`history 1.0-3.8 seed complete: written=${written}, skipped=${skipped}`);

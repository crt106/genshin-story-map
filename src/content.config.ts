import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 保持运行时 id 与文件名一致（仅去扩展名），避免 glob 默认 slug 化把
// "5.0.yaml" 变成 "50"，从而与 quest 的 version 引用 "5.0" 及 check:refs
// 使用的 basename 约定不一致。
const idFromFilename = ({ entry }: { entry: string }) => entry.replace(/\.[^.]+$/, '');

const step = z.object({
  when: z.enum(['before', 'play', 'after']),
  label: z.string(),
  video: reference('videos').optional(),
  image: z.string().optional(),
  spoiler: z.boolean().default(false),
});

const versions = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/versions', generateId: idFromFilename }),
  schema: z.object({
    name: z.string(),
    chapter: z.string(),
    region: z.string(),
    releaseDate: z.coerce.date(),
    pv: z.array(reference('videos')).default([]),
    characterDemos: z.array(reference('videos')).default([]),
  }),
});

const quests = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/quests', generateId: idFromFilename }),
  schema: z.object({
    type: z.enum(['archon', 'story', 'world', 'event']),
    title: z.string(),
    chapter: z.string(),
    version: reference('versions'),
    region: z.string(),
    order: z.number(),
    anchor: reference('quests').optional(), // 非 archon 任务悬挂的主线节点
    series: z.string().optional(), // 跨版本任务线 id（如 narzissenkreuz），同 id 自动成链
    cover: z.string().optional(),
    duration: z.string().optional(),
    note: z.string().optional(),
    characters: z.array(reference('characters')).default([]),
    prerequisites: z.array(reference('quests')).default([]),
    steps: z.array(step).default([]),
    fanworks: z.array(reference('videos')).default([]),
  }),
});

const characters = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/characters', generateId: idFromFilename }),
  schema: z.object({
    name: z.string(),
    region: z.string(),
    avatar: z.string().optional(),
    bio: z.string().optional(),
  }),
});

const foreshadows = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/foreshadows', generateId: idFromFilename }),
  schema: z.object({
    title: z.string(),
    plantedAt: z.array(z.object({
      quest: reference('quests'), desc: z.string(), spoiler: z.boolean().default(false),
    })).default([]),
    revealedAt: z.array(z.object({
      quest: reference('quests'), desc: z.string(), spoiler: z.boolean().default(true),
    })).default([]),
    characters: z.array(reference('characters')).default([]),
  }),
});

const videos = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './content/videos', generateId: idFromFilename }),
  schema: z.object({
    bv: z.string().regex(/^BV[0-9A-Za-z]+$/),
    type: z.enum(['versionPV', 'charDemo', 'storyPV', 'ep', 'short', 'fanwork']),
    title: z.string().optional(),   // fetch-bili 脚本自动填充
    cover: z.string().optional(),   // fetch-bili 下载后填充本地路径
    note: z.string().optional(),    // 二创推荐语
    spoiler: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/pages' }),
  schema: z.object({ title: z.string() }),
});

export const collections = { versions, quests, characters, foreshadows, videos, pages };

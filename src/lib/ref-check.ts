/**
 * 构建期引用完整性校验（纯函数，便于单测）。
 *
 * Astro 7 的 `reference()` 在目标缺失时不会中断构建（getEntry 仅打印日志并返回
 * undefined），因此需要在 check:refs 阶段主动校验所有跨集合引用是否存在，
 * 缺失即返回可读错误信息（含出错文件 id 与缺失目标 id）。
 */

/** 集合 id 的集合，接受 Set 或数组两种形式。 */
type IdSet = Set<string> | string[];

export interface RefDb {
  /** quest id → quest 数据（含 version/anchor/prerequisites/characters/steps/fanworks 等字段）。 */
  quests: Record<string, any>;
  /** foreshadow id → foreshadow 数据（含 plantedAt/revealedAt/characters）。 */
  foreshadows: Record<string, any>;
  /**
   * version 集合。传 Record（id → 数据）时会额外校验其 pv[]/characterDemos[] 引用；
   * 传 Set/数组时仅作为 quest.version 的目标集合。
   */
  versions: Record<string, any> | IdSet;
  /** 存在的 character id 集合。 */
  characters: IdSet;
  /** 存在的 video id 集合。 */
  videos: IdSet;
}

function isIdCollection(v: unknown): v is IdSet {
  return Array.isArray(v) || v instanceof Set;
}

function toSet(ids: IdSet): Set<string> {
  return ids instanceof Set ? ids : new Set(ids);
}

/**
 * 校验 db 中所有引用是否指向存在的条目。
 * @returns 人类可读的错误字符串数组；全部合法时为 []。
 */
export function checkReferences(db: RefDb): string[] {
  const errors: string[] = [];
  const versionRecords = isIdCollection(db.versions) ? null : db.versions;
  const versionSet = versionRecords
    ? new Set(Object.keys(versionRecords))
    : toSet(db.versions as IdSet);
  const characterSet = toSet(db.characters);
  const videoSet = toSet(db.videos);
  const questSet = new Set(Object.keys(db.quests ?? {}));

  const need = (
    set: Set<string>,
    value: unknown,
    kind: string,
    ownerKind: string,
    ownerId: string,
    field: string,
  ) => {
    if (value == null) return;
    const id = String(value);
    if (!set.has(id)) {
      errors.push(
        `${ownerKind} "${ownerId}" 的 ${field} 引用了不存在的 ${kind} "${id}"`,
      );
    }
  };

  for (const [id, q] of Object.entries(db.quests ?? {})) {
    need(versionSet, q.version, 'version', 'quest', id, 'version');
    need(questSet, q.anchor, 'quest', 'quest', id, 'anchor');
    for (const pre of q.prerequisites ?? []) {
      need(questSet, pre, 'quest', 'quest', id, 'prerequisites');
    }
    for (const c of q.characters ?? []) {
      need(characterSet, c, 'character', 'quest', id, 'characters');
    }
    for (const s of q.steps ?? []) {
      need(videoSet, s?.video, 'video', 'quest', id, 'steps[].video');
    }
    for (const f of q.fanworks ?? []) {
      need(videoSet, f, 'video', 'quest', id, 'fanworks');
    }
  }

  for (const [id, v] of Object.entries(versionRecords ?? {})) {
    for (const pv of v.pv ?? []) {
      need(videoSet, pv, 'video', 'version', id, 'pv');
    }
    for (const demo of v.characterDemos ?? []) {
      need(videoSet, demo, 'video', 'version', id, 'characterDemos');
    }
  }

  for (const [id, v] of Object.entries(db.foreshadows ?? {})) {
    for (const p of v.plantedAt ?? []) {
      need(questSet, p?.quest, 'quest', 'foreshadow', id, 'plantedAt[].quest');
    }
    for (const r of v.revealedAt ?? []) {
      need(questSet, r?.quest, 'quest', 'foreshadow', id, 'revealedAt[].quest');
    }
    for (const c of v.characters ?? []) {
      need(characterSet, c, 'character', 'foreshadow', id, 'characters');
    }
  }

  return errors;
}

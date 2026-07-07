import { describe, it, expect } from 'vitest';
import { checkReferences, type RefDb } from '@/lib/ref-check';

/** 构造一个引用全部合法的最小数据库。各测试在其基础上做破坏性修改。 */
function validDb(): RefDb {
  return {
    quests: {
      'aq-1': {
        type: 'archon',
        version: '5.0',
        characters: ['mavuika'],
        prerequisites: [],
        steps: [{ when: 'before', label: 'PV', video: 'v-pv' }],
        fanworks: [],
      },
      'lq-1': {
        type: 'story',
        version: '5.0',
        anchor: 'aq-1',
        characters: ['mualani'],
        prerequisites: ['aq-1'],
        steps: [{ when: 'play', label: '做任务' }],
        fanworks: ['v-fan'],
      },
    },
    foreshadows: {
      'fs-1': {
        plantedAt: [{ quest: 'aq-1', desc: 'x' }],
        revealedAt: [{ quest: 'lq-1', desc: 'y' }],
        characters: ['mavuika'],
      },
    },
    versions: new Set(['5.0']),
    characters: new Set(['mavuika', 'mualani']),
    videos: new Set(['v-pv', 'v-fan']),
  };
}

describe('checkReferences', () => {
  it('合法数据库返回空数组', () => {
    expect(checkReferences(validDb())).toEqual([]);
  });

  it('steps 中引用不存在的视频报错', () => {
    const db = validDb();
    db.quests['aq-1'].steps[0].video = 'v-missing';
    const errors = checkReferences(db);
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('aq-1');
    expect(errors[0]).toContain('v-missing');
  });

  it('version 引用不存在的版本报错', () => {
    const db = validDb();
    db.quests['lq-1'].version = '9.9';
    const errors = checkReferences(db);
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('lq-1');
    expect(errors[0]).toContain('9.9');
  });

  it('foreshadow 引用不存在的任务报错', () => {
    const db = validDb();
    db.foreshadows['fs-1'].plantedAt[0].quest = 'quest-missing';
    const errors = checkReferences(db);
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('fs-1');
    expect(errors[0]).toContain('quest-missing');
  });

  it('接受数组形式的 versions/characters/videos', () => {
    const db = validDb();
    db.versions = ['5.0'];
    db.characters = ['mavuika', 'mualani'];
    db.videos = ['v-pv', 'v-fan'];
    expect(checkReferences(db)).toEqual([]);
  });

  it('versions 传 Record 时校验 pv/characterDemos 且合法则通过', () => {
    const db = validDb();
    db.versions = {
      '5.0': { pv: ['v-pv'], characterDemos: ['v-fan'] },
    };
    expect(checkReferences(db)).toEqual([]);
  });

  it('version 的 pv 引用不存在的视频报错', () => {
    const db = validDb();
    db.versions = {
      '5.0': { pv: ['v-nope'], characterDemos: [] },
    };
    const errors = checkReferences(db);
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('5.0');
    expect(errors[0]).toContain('v-nope');
  });

  it('一次汇总多个错误', () => {
    const db = validDb();
    db.quests['aq-1'].characters = ['ghost'];
    db.quests['lq-1'].prerequisites = ['no-such-quest'];
    const errors = checkReferences(db);
    expect(errors.length).toBe(2);
  });
});

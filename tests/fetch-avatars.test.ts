import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveSideIcons } from '@/lib/fetch-avatars-core';

const avatars = JSON.parse(readFileSync('tests/fixtures/agd/ExcelBinOutput/AvatarExcelConfigData.json', 'utf8'));
const textMap = { '111': '林尼', '222': '莱欧斯利', '333': '残缺条目' };

describe('resolveSideIcons', () => {
  it('按中文名匹配出侧脸图标名', () => {
    const { matches } = resolveSideIcons([{ id: 'lyney', name: '林尼' }], { avatars, textMap });
    expect(matches).toEqual([{ id: 'lyney', sideIconName: 'UI_AvatarIcon_Side_Liney' }]);
  });

  it('匹配不到的角色进 warnings 不进 matches', () => {
    const { matches, warnings } = resolveSideIcons([{ id: 'dainsleif', name: '戴因斯雷布' }], { avatars, textMap });
    expect(matches).toEqual([]);
    expect(warnings[0]).toContain('dainsleif');
  });

  it('缺 sideIconName 的条目（字段混淆）被忽略', () => {
    const { matches } = resolveSideIcons([{ id: 'x', name: '残缺条目' }], { avatars, textMap });
    expect(matches).toEqual([]);
  });
});

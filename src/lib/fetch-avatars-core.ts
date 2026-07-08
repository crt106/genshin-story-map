// 按角色中文名从 AGD AvatarExcelConfigData 匹配侧脸图标名（纯函数，CLI 与测试共用）。
// 字段可能被混淆缺失：缺 sideIconName 或名字解析不出的条目直接忽略。
export interface AvatarMatch { id: string; sideIconName: string }

export function resolveSideIcons(
  characters: Array<{ id: string; name: string }>,
  agd: { avatars: any[]; textMap: Record<string, string> },
): { matches: AvatarMatch[]; warnings: string[] } {
  const byName = new Map<string, string>();
  for (const a of agd.avatars) {
    const name = agd.textMap[String(a.nameTextMapHash)];
    if (name && typeof a.sideIconName === 'string' && a.sideIconName && !byName.has(name)) {
      byName.set(name, a.sideIconName);
    }
  }
  const matches: AvatarMatch[] = [];
  const warnings: string[] = [];
  for (const c of characters) {
    const icon = byName.get(c.name);
    if (icon) matches.push({ id: c.id, sideIconName: icon });
    else warnings.push(`${c.id}(${c.name}): AGD 中无同名可实装角色，跳过`);
  }
  return { matches, warnings };
}

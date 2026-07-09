import type { ElementDefinition } from 'cytoscape';
import { sitePath } from './site-path';

export interface GraphInput {
  characters: Array<{ id: string; name: string }>;
  foreshadows: Array<{ id: string; title: string; questIds: string[]; characterIds: string[] }>;
  quests: Array<{ id: string; title: string; version: string }>;
}

export function buildGraphElements(input: GraphInput): ElementDefinition[] {
  const els: ElementDefinition[] = [];
  const questSet = new Set(input.quests.map((q) => q.id));
  const charSet = new Set(input.characters.map((c) => c.id));
  const edgeIds = new Set<string>();

  for (const c of input.characters)
    els.push({ data: { id: `c-${c.id}`, label: c.name, kind: 'character', href: sitePath(`/characters/${c.id}`) } });
  for (const q of input.quests)
    els.push({ data: { id: `q-${q.id}`, label: q.title, kind: 'quest', href: sitePath(`/versions/${q.version}#${q.id}`) } });
  for (const f of input.foreshadows) {
    els.push({ data: { id: `f-${f.id}`, label: f.title, kind: 'foreshadow', href: sitePath('/connections') } });
    for (const qid of f.questIds) if (questSet.has(qid)) {
      const id = `e-${f.id}-q-${qid}`;
      if (edgeIds.has(id)) continue;
      edgeIds.add(id);
      els.push({ data: { id, source: `f-${f.id}`, target: `q-${qid}` } });
    }
    for (const cid of f.characterIds) if (charSet.has(cid)) {
      const id = `e-${f.id}-c-${cid}`;
      if (edgeIds.has(id)) continue;
      edgeIds.add(id);
      els.push({ data: { id, source: `f-${f.id}`, target: `c-${cid}` } });
    }
  }
  return els;
}

// canvas-types.ts 中的公共类型，后续组件与页面均消费
export interface SeriesNeighbor { questId: string; title: string; version: string }
export interface CharacterRef { id: string; name: string; avatar?: string }
export interface StepView {
  when: 'before' | 'play' | 'after'; label: string; spoiler: boolean;
  video?: { bv: string; title?: string; cover?: string }; image?: string;
}
export interface ForeshadowLink {
  foreshadowId: string; foreshadowTitle: string; role: 'planted' | 'revealed';
  desc: string; spoiler: boolean;
  otherQuests: Array<{ id: string; title: string; version: string }>;
}
export interface CanvasQuestData {
  id: string; type: 'archon' | 'story' | 'world' | 'event';
  title: string; chapter: string; order: number; anchor?: string;
  cover?: string; avatar?: string; duration?: string; note?: string;
  seriesPrev?: SeriesNeighbor; seriesNext?: SeriesNeighbor;
  characters: CharacterRef[]; steps: StepView[]; foreshadows: ForeshadowLink[];
}

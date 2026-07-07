import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SpoilerProvider } from '@/components/spoiler';
import { ArchonQuestNode, BranchQuestNode } from '@/components/canvas-nodes';
import type { CanvasQuestData } from '@/lib/canvas-types';

const base: CanvasQuestData = {
  id: 'aq-1', type: 'archon', title: '炽烈的还魂之诗', chapter: '第五章·第一幕',
  order: 100, cover: '/covers/quests/aq-1.jpg', duration: '约7小时',
  characters: [], steps: [], foreshadows: [],
};

describe('画布节点', () => {
  it('主线卡渲染标题、章节副标题与封面', () => {
    render(<SpoilerProvider><ArchonQuestNode data={base} /></SpoilerProvider>);
    expect(screen.getByText('炽烈的还魂之诗')).toBeInTheDocument();
    expect(screen.getByText('第五章·第一幕')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', '/covers/quests/aq-1.jpg');
  });

  it('无封面时显示纹样占位（未完待续风格）', () => {
    render(<SpoilerProvider><ArchonQuestNode data={{ ...base, cover: undefined }} /></SpoilerProvider>);
    expect(screen.getByTestId('cover-placeholder')).toBeInTheDocument();
  });

  it('分支条渲染标题与提示语', () => {
    render(<SpoilerProvider>
      <BranchQuestNode data={{ ...base, id: 's1', type: 'story', title: '玛拉之水', chapter: '沉玉之章 第一幕', note: '建议在5.2前做完' }} />
    </SpoilerProvider>);
    expect(screen.getByText('玛拉之水')).toBeInTheDocument();
    expect(screen.getByText('建议在5.2前做完')).toBeInTheDocument();
  });
});

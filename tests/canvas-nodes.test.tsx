import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SpoilerProvider } from '@/components/spoiler';
import { ArchonQuestNode, BranchQuestNode, SeriesLinkNode } from '@/components/canvas-nodes';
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

describe('分支卡头像', () => {
  const withAvatar = { ...base, id: 's1', title: '被遗忘的怪盗', avatar: '/avatars/lyney.png' };

  it('story 类型显示侧脸头像', () => {
    render(<SpoilerProvider><BranchQuestNode data={{ ...withAvatar, type: 'story' }} /></SpoilerProvider>);
    expect(screen.getByTestId('side-avatar')).toHaveAttribute('src', '/avatars/lyney.png');
  });

  it('world 类型即使有 avatar 也不显示头像', () => {
    render(<SpoilerProvider><BranchQuestNode data={{ ...withAvatar, type: 'world' }} /></SpoilerProvider>);
    expect(screen.queryByTestId('side-avatar')).toBeNull();
  });
});

describe('SeriesLinkNode', () => {
  it('渲染跳转链接并携带 focus 参数', () => {
    render(<SeriesLinkNode data={{
      targetQuestId: 'wq-unfinished-comedy-1', targetVersion: '4.1',
      label: '→ 续于 4.1「未完成的喜剧」', direction: 'next',
    }} />);
    const a = screen.getByRole('link', { name: '→ 续于 4.1「未完成的喜剧」' });
    expect(a).toHaveAttribute('href', '/versions/4.1?focus=wq-unfinished-comedy-1');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MobileVersionTimeline } from '@/components/mobile-version-timeline';
import type { CanvasQuestData } from '@/lib/canvas-types';

const quests: CanvasQuestData[] = [
  {
    id: 'aq-1', type: 'archon', title: '魔神任务', chapter: '第一幕', order: 100,
    cover: '/covers/quests/aq-1.jpg', duration: '约2小时', characters: [], steps: [], foreshadows: [],
  },
  {
    id: 'wq-1', type: 'world', title: '世界任务', chapter: '探索区域', order: 110,
    seriesNext: { questId: 'wq-2', title: '后续任务', version: '4.1' },
    characters: [], steps: [], foreshadows: [],
  },
];

describe('MobileVersionTimeline', () => {
  it('按顺序渲染任务并支持点击打开详情', () => {
    const onSelect = vi.fn();
    render(
      <MobileVersionTimeline
        quests={quests}
        activeId="aq-1"
        onActiveChange={() => {}}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByText('魔神任务', { selector: 'h2' })).toBeInTheDocument();
    expect(document.querySelector('.mobile-quest-cover')).toHaveAttribute('src', '/covers/quests/aq-1.jpg');
    fireEvent.click(screen.getByRole('button', { name: /世界任务/ }));
    expect(onSelect).toHaveBeenCalledWith(quests[1]);
  });

  it('跨版本链接使用 focus 深链', () => {
    render(
      <MobileVersionTimeline
        quests={quests}
        activeId={null}
        onActiveChange={() => {}}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByRole('link', { name: /续于 4.1/ }))
      .toHaveAttribute('href', '/versions/4.1?focus=wq-2');
  });
});

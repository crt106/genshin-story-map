import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpoilerProvider } from '@/components/spoiler';
import { QuestPanel } from '@/components/quest-panel';
import type { CanvasQuestData } from '@/lib/canvas-types';

const quest: CanvasQuestData = {
  id: 'aq-1', type: 'archon', title: '炽烈的还魂之诗', chapter: '第五章·第一幕', order: 100,
  duration: '约7小时',
  characters: [{ id: 'mavuika', name: '玛薇卡' }],
  steps: [
    { when: 'before', label: '版本PV', spoiler: false, video: { bv: 'BV1yYWDeVEeZ', title: '「炽烈的还魂之诗」' } },
    { when: 'after', label: 'EP', spoiler: true, video: { bv: 'BV1PgWDe2Eqd' } },
  ],
  foreshadows: [{
    foreshadowId: 'khaenriah-cataclysm', foreshadowTitle: '坎瑞亚大灾变的真相',
    role: 'planted', desc: '深渊活动与灾变关联', spoiler: false,
    otherQuests: [{ id: 'aq-4-2-1', title: '虚空鼓动，劫火高扬', version: '4.2' }],
  }],
};

describe('QuestPanel', () => {
  it('quest 为 null 时不渲染', () => {
    const { container } = render(<SpoilerProvider><QuestPanel quest={null} onClose={() => {}} /></SpoilerProvider>);
    expect(container).toBeEmptyDOMElement();
  });

  it('渲染标题、人物链接与 B 站视频链接', () => {
    render(<SpoilerProvider><QuestPanel quest={quest} onClose={() => {}} /></SpoilerProvider>);
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: '炽烈的还魂之诗' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /玛薇卡/ })).toHaveAttribute('href', '/characters/mavuika');
    const v = screen.getByRole('link', { name: /版本PV/ });
    expect(v).toHaveAttribute('href', 'https://www.bilibili.com/video/BV1yYWDeVEeZ');
    expect(v).toHaveAttribute('target', '_blank');
  });

  it('渲染伏笔条目与关联任务跳转', () => {
    render(<SpoilerProvider><QuestPanel quest={quest} onClose={() => {}} /></SpoilerProvider>);
    expect(screen.getByText('坎瑞亚大灾变的真相')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /虚空鼓动，劫火高扬/ }))
      .toHaveAttribute('href', '/versions/4.2?focus=aq-4-2-1');
  });

  it('点击关闭按钮触发 onClose', () => {
    const onClose = vi.fn();
    render(<SpoilerProvider><QuestPanel quest={quest} onClose={onClose} /></SpoilerProvider>);
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('按 Escape 或点击遮罩可关闭', () => {
    const onClose = vi.fn();
    const { container } = render(<SpoilerProvider><QuestPanel quest={quest} onClose={onClose} /></SpoilerProvider>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    const backdrop = document.querySelector('.quest-panel-backdrop')!;
    fireEvent.mouseDown(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(container).toBeEmptyDOMElement();
  });
});

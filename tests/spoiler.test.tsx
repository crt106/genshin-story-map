import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SpoilerProvider, SpoilerToggle, Spoilered } from '@/components/spoiler';

const App = () => (
  <SpoilerProvider>
    <SpoilerToggle />
    <Spoilered spoiler={true}><span>剧透内容</span></Spoilered>
    <Spoilered spoiler={false}><span>普通内容</span></Spoilered>
  </SpoilerProvider>
);

describe('剧透开关', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.showSpoilers;
  });

  it('默认模糊剧透内容，普通内容不模糊', () => {
    render(<App />);
    expect(screen.getByText('剧透内容').parentElement).toHaveClass('spoiler-blur');
    expect(screen.getByText('普通内容').parentElement).not.toHaveClass('spoiler-blur');
  });

  it('点击开关后取消模糊并写入 localStorage', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByText('剧透内容').parentElement).not.toHaveClass('spoiler-blur');
    expect(localStorage.getItem('showSpoilers')).toBe('1');
    expect(document.documentElement.dataset.showSpoilers).toBe('1');
  });

  it('localStorage 为 1 时初始即显示', () => {
    localStorage.setItem('showSpoilers', '1');
    render(<App />);
    expect(screen.getByText('剧透内容').parentElement).not.toHaveClass('spoiler-blur');
  });

  it('外部修改 data-show-spoilers 为 0 时重新模糊剧透内容', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByText('剧透内容').parentElement).not.toHaveClass('spoiler-blur');
    document.documentElement.dataset.showSpoilers = '0';
    await waitFor(() =>
      expect(screen.getByText('剧透内容').parentElement).toHaveClass('spoiler-blur'));
  });
});

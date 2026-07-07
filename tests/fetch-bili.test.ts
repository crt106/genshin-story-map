import { describe, it, expect, vi } from 'vitest';
import { fetchVideoMeta } from '@/lib/fetch-bili-core';

const ok = { code: 0, data: { title: '「炽烈的还魂之诗」', pic: 'https://i0.hdslb.com/x.jpg' } };
const risky = { code: -412, message: '请求被拦截' };
const resp = (body: unknown) => ({ ok: true, json: async () => body }) as Response;

describe('fetchVideoMeta', () => {
  it('成功返回 title 与 pic，并带 UA/Referer 头', async () => {
    const fetchImpl = vi.fn(async () => resp(ok));
    const meta = await fetchVideoMeta('BV1yYWDeVEeZ', { fetchImpl, sleep: async () => {} });
    expect(meta).toEqual({ title: '「炽烈的还魂之诗」', pic: 'https://i0.hdslb.com/x.jpg' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('bvid=BV1yYWDeVEeZ');
    expect((init.headers as Record<string, string>)['Referer']).toBe('https://www.bilibili.com/');
    expect((init.headers as Record<string, string>)['User-Agent']).toMatch(/Mozilla/);
  });

  it('-412 风控时指数退避重试后成功', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(resp(risky))
      .mockResolvedValueOnce(resp(risky))
      .mockResolvedValueOnce(resp(ok));
    const delays: number[] = [];
    const meta = await fetchVideoMeta('BV1x', { fetchImpl, sleep: async (ms) => { delays.push(ms); } });
    expect(meta.title).toBe('「炽烈的还魂之诗」');
    expect(delays).toEqual([2000, 4000]);
  });

  it('重试3次仍风控则抛错', async () => {
    const fetchImpl = vi.fn(async () => resp(risky));
    await expect(fetchVideoMeta('BV1x', { fetchImpl, sleep: async () => {} }))
      .rejects.toThrow(/-412/);
    expect(fetchImpl).toHaveBeenCalledTimes(4); // 首次 + 3次重试
  });

  it('其他错误码直接抛错不重试', async () => {
    const fetchImpl = vi.fn(async () => resp({ code: -404, message: '啥都木有' }));
    await expect(fetchVideoMeta('BV1x', { fetchImpl, sleep: async () => {} })).rejects.toThrow(/-404/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

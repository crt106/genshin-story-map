export interface BiliDeps {
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Referer': 'https://www.bilibili.com/',
};
const RISK_CODES = new Set([-412, -352]);

export async function fetchVideoMeta(bv: string, deps: BiliDeps): Promise<{ title: string; pic: string }> {
  for (let attempt = 0; ; attempt++) {
    const res = await deps.fetchImpl(
      `https://api.bilibili.com/x/web-interface/view?bvid=${bv}`, { headers: HEADERS });
    const body = (await res.json()) as { code: number; message?: string; data?: { title: string; pic: string } };
    if (body.code === 0 && body.data) return { title: body.data.title, pic: body.data.pic };
    if (RISK_CODES.has(body.code) && attempt < 3) {
      await deps.sleep(2000 * 2 ** attempt);
      continue;
    }
    throw new Error(`B站API错误 code=${body.code} (${body.message ?? ''}) bv=${bv}`);
  }
}

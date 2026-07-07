import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const KEY = 'showSpoilers';
const Ctx = createContext<{ show: boolean; toggle: () => void }>({ show: false, toggle: () => {} });

export function SpoilerProvider({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(() =>
    typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1');
  useEffect(() => {
    localStorage.setItem(KEY, show ? '1' : '0');
    document.documentElement.dataset.showSpoilers = show ? '1' : '0';
  }, [show]);
  return <Ctx.Provider value={{ show, toggle: () => setShow((s) => !s) }}>{children}</Ctx.Provider>;
}

export const useSpoiler = () => useContext(Ctx);

export function SpoilerToggle() {
  const { show, toggle } = useSpoiler();
  return (
    <button role="switch" aria-checked={show} onClick={toggle}
      className="title-bar glow-hover rounded px-3 py-1.5 text-sm font-semibold">
      {show ? '☾ 隐藏剧透内容' : '☀ 显示剧透内容'}
    </button>
  );
}

export function Spoilered({ spoiler, children }: { spoiler: boolean; children: ReactNode }) {
  const { show } = useSpoiler();
  const blurred = spoiler && !show;
  return (
    <div className={blurred ? 'spoiler-blur' : ''} aria-hidden={blurred}>
      {children}
    </div>
  );
}

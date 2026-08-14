import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const KEY = 'showSpoilers';
const Ctx = createContext<{ show: boolean; toggle: () => void }>({ show: false, toggle: () => {} });

export function SpoilerProvider({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(() =>
    typeof document !== 'undefined' &&
    (document.documentElement.dataset.showSpoilers ??
      (localStorage.getItem(KEY) === '1' ? '1' : '0')) === '1');
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setShow(root.dataset.showSpoilers === '1');
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-show-spoilers'] });
    return () => observer.disconnect();
  }, []);
  const toggle = () => {
    const next = document.documentElement.dataset.showSpoilers === '1' ? '0' : '1';
    localStorage.setItem(KEY, next);
    document.documentElement.dataset.showSpoilers = next;
    setShow(next === '1');
  };
  return <Ctx.Provider value={{ show, toggle }}>{children}</Ctx.Provider>;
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
    <div className={blurred ? 'spoiler-blur' : ''} aria-hidden={blurred} inert={blurred}>
      {children}
    </div>
  );
}

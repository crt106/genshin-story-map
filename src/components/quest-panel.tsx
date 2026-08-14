import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import type { CanvasQuestData, StepView } from '@/lib/canvas-types';
import { Spoilered } from '@/components/spoiler';
import { sitePath } from '@/lib/site-path';

const WHEN_LABEL = { before: '先看', play: '游玩', after: '通关后看' } as const;
const EXIT_DURATION = 220;

function StepCard({ step }: { step: StepView }) {
  const inner = (
    <div className="title-bar flex items-center gap-2.5 px-3 py-2.5 text-sm">
      <span className={`gi-badge shrink-0 ${step.when === 'play' ? 'gi-badge-blue' : ''}`}>{WHEN_LABEL[step.when]}</span>
      <span className="min-w-0 shrink-0 font-semibold">{step.label}</span>
      {step.video?.title && <span className="relative z-10 min-w-0 flex-1 truncate text-xs text-ink-soft">{step.video.title}</span>}
    </div>
  );
  return (
    <Spoilered spoiler={step.spoiler}>
      {step.video ? (
        <a href={`https://www.bilibili.com/video/${step.video.bv}`} target="_blank" rel="noreferrer" className="block glow-hover">
          {inner}
        </a>
      ) : step.image ? (
        <div>{inner}<img src={sitePath(step.image)} alt={step.label} className="gi-media mt-1.5 w-full" /></div>
      ) : inner}
    </Spoilered>
  );
}

export function QuestPanel({ quest, onClose }: { quest: CanvasQuestData | null; onClose: () => void }) {
  const [displayedQuest, setDisplayedQuest] = useState<CanvasQuestData | null>(quest);
  const [closing, setClosing] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const open = displayedQuest !== null;

  useEffect(() => {
    if (quest) {
      setDisplayedQuest(quest);
      setClosing(false);
      return;
    }
    if (!displayedQuest) return;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setDisplayedQuest(null);
      setClosing(false);
    }, EXIT_DURATION);
    return () => window.clearTimeout(timer);
  }, [quest, displayedQuest]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((element) => !element.closest('[inert]'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!displayedQuest) return null;
  const titleId = `quest-panel-title-${displayedQuest.id}`;

  return createPortal(
    <div
      className={`quest-panel-backdrop ${closing ? 'is-closing' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`gi-panel quest-detail-panel ${closing ? 'is-closing' : ''}`}
      >
        <div key={displayedQuest.id} className="quest-panel-content">
          <div className="flex items-start justify-between">
            <div>
              <h2 id={titleId} className="text-xl font-semibold tracking-wide text-gold">{displayedQuest.title}</h2>
              <p className="mt-1.5 text-sm text-white/70">
                {displayedQuest.chapter}{displayedQuest.duration && ` · ${displayedQuest.duration}`}
              </p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="关闭"
              onClick={onClose}
              className="quest-panel-close flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-white/70 transition hover:border-gold hover:text-gold"
            >
              ×
            </button>
          </div>
          {displayedQuest.note && (
            <p className="mt-3 rounded border border-gold/25 bg-gold/10 px-3 py-2 text-sm text-[#ffd98a]">
              {displayedQuest.note}
            </p>
          )}

          {displayedQuest.characters.length > 0 && (
            <section className="mt-6">
              <h3 className="gi-section-title mb-3">登场人物</h3>
              <div className="flex flex-wrap gap-2">
                {displayedQuest.characters.map((character) => (
                  <a
                    key={character.id}
                    href={sitePath(`/characters/${character.id}`)}
                    className="title-bar glow-hover flex items-center gap-1.5 !rounded-full px-3.5 py-1 text-sm"
                  >
                    {character.avatar && <img src={sitePath(character.avatar)} alt="" className="h-5 w-5 rounded-full" />}
                    {character.name}
                  </a>
                ))}
              </div>
            </section>
          )}

          {displayedQuest.steps.length > 0 && (
            <section className="mt-6">
              <h3 className="gi-section-title mb-3">观看顺序</h3>
              <div className="space-y-2.5">{displayedQuest.steps.map((step, index) => <StepCard key={index} step={step} />)}</div>
            </section>
          )}

          {displayedQuest.foreshadows.length > 0 && (
            <section className="mt-6">
              <h3 className="gi-section-title mb-3">伏笔关联</h3>
              {displayedQuest.foreshadows.map((foreshadow) => (
                <Spoilered key={foreshadow.foreshadowId + foreshadow.role} spoiler={foreshadow.spoiler}>
                  <div className="mb-2.5 rounded-md border border-white/10 bg-white/5 p-3.5 text-sm backdrop-blur-sm">
                    <p className="font-semibold text-gold">
                      {foreshadow.foreshadowTitle}
                      <span className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-normal text-white/60">
                        {foreshadow.role === 'planted' ? '于此埋设' : '于此揭示'}
                      </span>
                    </p>
                    <p className="mt-1.5 leading-relaxed text-white/80">{foreshadow.desc}</p>
                    {foreshadow.otherQuests.map((otherQuest) => (
                      <a
                        key={otherQuest.id}
                        href={sitePath(`/versions/${otherQuest.version}?focus=${otherQuest.id}`)}
                        className="mt-1.5 block text-xs text-[#9fb4ff] transition hover:text-gold"
                      >
                        ◆ {otherQuest.title}（{otherQuest.version}）
                      </a>
                    ))}
                  </div>
                </Spoilered>
              ))}
            </section>
          )}
        </div>
      </aside>
    </div>,
    document.body,
  );
}

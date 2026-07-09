import { createPortal } from 'react-dom';
import type { CanvasQuestData, StepView } from '@/lib/canvas-types';
import { Spoilered } from '@/components/spoiler';
import { sitePath } from '@/lib/site-path';

const WHEN_LABEL = { before: '先看', play: '游玩', after: '通关后看' } as const;

function StepCard({ step }: { step: StepView }) {
  const inner = (
    <div className="title-bar flex items-center gap-2 px-3 py-2.5 text-sm">
      <span className={`gi-badge shrink-0 ${step.when === 'play' ? 'gi-badge-blue' : ''}`}>{WHEN_LABEL[step.when]}</span>
      <span className="font-semibold">{step.label}</span>
      {step.video?.title && <span className="relative z-10 truncate text-xs text-[#9a8a64]">{step.video.title}</span>}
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
  if (!quest) return null;
  // portal 到 body：main(relative z-10) 的层叠上下文会把面板 z 值封顶在头部导航之下
  return createPortal(
    <aside className="gi-panel fixed right-0 top-0 z-50 h-full w-[400px] max-w-full overflow-y-auto p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-wide text-gold">{quest.title}</h2>
          <p className="mt-1.5 text-sm text-white/70">{quest.chapter}{quest.duration && ` · ${quest.duration}`}</p>
        </div>
        <button aria-label="关闭" onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 text-white/60 transition hover:border-gold hover:text-gold">
          ✕
        </button>
      </div>
      {quest.note && <p className="mt-3 rounded border border-gold/25 bg-gold/10 px-3 py-2 text-sm text-[#ffd98a]">{quest.note}</p>}

      {quest.characters.length > 0 && (
        <section className="mt-6">
          <h3 className="gi-section-title mb-3">登场人物</h3>
          <div className="flex flex-wrap gap-2">
            {quest.characters.map((c) => (
              <a key={c.id} href={sitePath(`/characters/${c.id}`)}
                 className="title-bar glow-hover flex items-center gap-1.5 !rounded-full px-3.5 py-1 text-sm">
                {c.avatar && <img src={sitePath(c.avatar)} alt="" className="h-5 w-5 rounded-full" />}{c.name}
              </a>
            ))}
          </div>
        </section>
      )}

      {quest.steps.length > 0 && (
        <section className="mt-6">
          <h3 className="gi-section-title mb-3">观看顺序</h3>
          <div className="space-y-2.5">{quest.steps.map((s, i) => <StepCard key={i} step={s} />)}</div>
        </section>
      )}

      {quest.foreshadows.length > 0 && (
        <section className="mt-6">
          <h3 className="gi-section-title mb-3">伏笔关联</h3>
          {quest.foreshadows.map((f) => (
            <Spoilered key={f.foreshadowId + f.role} spoiler={f.spoiler}>
              <div className="mb-2.5 rounded-md border border-white/10 bg-white/5 p-3.5 text-sm backdrop-blur-sm">
                <p className="font-semibold text-gold">
                  {f.foreshadowTitle}
                  <span className="ml-2 rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-normal text-white/60">
                    {f.role === 'planted' ? '于此埋设' : '于此揭示'}
                  </span>
                </p>
                <p className="mt-1.5 leading-relaxed text-white/80">{f.desc}</p>
                {f.otherQuests.map((oq) => (
                  <a key={oq.id} href={sitePath(`/versions/${oq.version}#${oq.id}`)}
                     className="mt-1.5 block text-xs text-[#9fb4ff] transition hover:text-gold">
                    ◆ {oq.title}（{oq.version}）
                  </a>
                ))}
              </div>
            </Spoilered>
          ))}
        </section>
      )}
    </aside>,
    document.body,
  );
}

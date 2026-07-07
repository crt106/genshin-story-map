import type { CanvasQuestData, StepView } from '@/lib/canvas-types';
import { Spoilered } from '@/components/spoiler';

const WHEN_LABEL = { before: '先看', play: '游玩', after: '通关后看' } as const;

function StepCard({ step }: { step: StepView }) {
  const inner = (
    <div className="title-bar flex items-center gap-2 rounded-sm px-3 py-2 text-sm">
      <span className="rounded bg-gold px-1.5 py-0.5 text-xs text-white">{WHEN_LABEL[step.when]}</span>
      <span className="font-semibold">{step.label}</span>
      {step.video?.title && <span className="truncate text-xs text-[#8a7a55]">{step.video.title}</span>}
    </div>
  );
  return (
    <Spoilered spoiler={step.spoiler}>
      {step.video ? (
        <a href={`https://www.bilibili.com/video/${step.video.bv}`} target="_blank" rel="noreferrer" className="block glow-hover">
          {inner}
        </a>
      ) : step.image ? (
        <div>{inner}<img src={step.image} alt={step.label} className="mt-1 w-full rounded" /></div>
      ) : inner}
    </Spoilered>
  );
}

export function QuestPanel({ quest, onClose }: { quest: CanvasQuestData | null; onClose: () => void }) {
  if (!quest) return null;
  return (
    <aside className="fixed right-0 top-0 z-30 h-full w-[400px] max-w-full overflow-y-auto bg-[#1d2452]/95 p-5 shadow-2xl backdrop-blur">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gold">{quest.title}</h2>
          <p className="mt-1 text-sm text-white/70">{quest.chapter}{quest.duration && ` · ${quest.duration}`}</p>
        </div>
        <button aria-label="关闭" onClick={onClose} className="text-white/60 hover:text-white">✕</button>
      </div>
      {quest.note && <p className="mt-2 text-sm text-gold">{quest.note}</p>}

      {quest.characters.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm text-white/60">登场人物</h3>
          <div className="flex flex-wrap gap-2">
            {quest.characters.map((c) => (
              <a key={c.id} href={`/characters/${c.id}`}
                 className="title-bar glow-hover flex items-center gap-1.5 rounded-full px-3 py-1 text-sm">
                {c.avatar && <img src={c.avatar} alt="" className="h-5 w-5 rounded-full" />}{c.name}
              </a>
            ))}
          </div>
        </section>
      )}

      {quest.steps.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm text-white/60">观看顺序</h3>
          <div className="space-y-2">{quest.steps.map((s, i) => <StepCard key={i} step={s} />)}</div>
        </section>
      )}

      {quest.foreshadows.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-sm text-white/60">伏笔关联</h3>
          {quest.foreshadows.map((f) => (
            <Spoilered key={f.foreshadowId + f.role} spoiler={f.spoiler}>
              <div className="mb-2 rounded bg-white/5 p-3 text-sm">
                <p className="font-semibold text-gold">
                  {f.foreshadowTitle}
                  <span className="ml-2 text-xs text-white/60">{f.role === 'planted' ? '于此埋设' : '于此揭示'}</span>
                </p>
                <p className="mt-1 text-white/80">{f.desc}</p>
                {f.otherQuests.map((oq) => (
                  <a key={oq.id} href={`/versions/${oq.version}#${oq.id}`}
                     className="mt-1 block text-xs text-[#9fb4ff] hover:text-white">
                    → {oq.title}（{oq.version}）
                  </a>
                ))}
              </div>
            </Spoilered>
          ))}
        </section>
      )}
    </aside>
  );
}

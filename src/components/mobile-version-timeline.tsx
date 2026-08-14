import { useEffect } from 'react';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { sitePath } from '@/lib/site-path';

const TYPE_LABEL: Record<CanvasQuestData['type'], string> = {
  archon: '魔神任务',
  story: '传说任务',
  world: '世界任务',
  event: '活动剧情',
};

interface Props {
  quests: CanvasQuestData[];
  activeId: string | null;
  onActiveChange: (id: string) => void;
  onSelect: (quest: CanvasQuestData) => void;
}

export function MobileVersionTimeline({ quests, activeId, onActiveChange, onSelect }: Props) {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top));
      const id = visible[0]?.target.getAttribute('data-mobile-quest');
      if (id) onActiveChange(id);
    }, { rootMargin: '-20% 0px -62% 0px', threshold: 0.05 });
    document.querySelectorAll('[data-mobile-quest]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [quests, onActiveChange]);

  return (
    <div className="mobile-journey" aria-label="版本任务历程">
      {quests.map((quest, index) => {
        const active = quest.id === activeId;
        return (
          <article
            id={quest.id}
            key={quest.id}
            data-mobile-quest={quest.id}
            className={`mobile-quest-item ${active ? 'is-active' : ''}`}
          >
            <span className="mobile-quest-marker" aria-hidden="true"><span>{index + 1}</span></span>
            <button
              type="button"
              className={`mobile-quest-card quest-type-${quest.type}`}
              onClick={() => onSelect(quest)}
            >
              {quest.type === 'archon' && quest.cover && (
                <img src={sitePath(quest.cover)} alt="" className="mobile-quest-cover" />
              )}
              <div className="mobile-quest-copy">
                <div className="mobile-quest-meta">
                  <span>{TYPE_LABEL[quest.type]}</span>
                  {quest.duration && <span>{quest.duration}</span>}
                </div>
                <h2>{quest.title}</h2>
                <p>{quest.chapter}</p>
                {quest.note && <p className="mobile-quest-note">{quest.note}</p>}
              </div>
              {quest.type === 'story' && quest.avatar && (
                <img src={sitePath(quest.avatar)} alt="" className="mobile-quest-avatar" />
              )}
            </button>
            {(quest.seriesPrev || quest.seriesNext) && (
              <div className="mobile-series-links">
                {quest.seriesPrev && (
                  <a href={sitePath(`/versions/${quest.seriesPrev.version}?focus=${quest.seriesPrev.questId}`)}>
                    接 {quest.seriesPrev.version}「{quest.seriesPrev.title}」
                  </a>
                )}
                {quest.seriesNext && (
                  <a href={sitePath(`/versions/${quest.seriesNext.version}?focus=${quest.seriesNext.questId}`)}>
                    续于 {quest.seriesNext.version}「{quest.seriesNext.title}」
                  </a>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

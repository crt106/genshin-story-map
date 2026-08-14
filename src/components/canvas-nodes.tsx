import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { CanvasQuestData } from '@/lib/canvas-types';
import type { SeriesLinkData } from '@/lib/canvas-layout';
import { sitePath } from '@/lib/site-path';

export function ArchonQuestNode({ data }: { data: CanvasQuestData }) {
  return (
    <div className="glow-hover w-[480px] cursor-pointer">
      <div className="gi-frame p-1.5">
        <span className="corner-b" />
        {data.cover ? (
          <div className="relative">
            <img src={sitePath(data.cover)} alt={data.title} className="gi-media h-[250px] w-full object-cover" />
            {/* 封面下缘压暗：任务卡向标题条过渡的暗部（对照游戏任务卡质感） */}
            <span aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[4px] bg-gradient-to-t from-[#0c1030]/45 via-transparent to-transparent" />
          </div>
        ) : (
          <div data-testid="cover-placeholder"
            className="gi-media gi-placeholder flex h-[250px] w-full items-center justify-center text-6xl">
            ❖
          </div>
        )}
      </div>
      <div className="title-bar mx-1.5 mt-2.5 flex items-center justify-between gap-4 px-4 py-2.5">
        <span className="min-w-0 truncate text-[15px] font-semibold tracking-wide">{data.title}</span>
        {data.duration && <span className="relative z-10 shrink-0 text-xs text-ink-soft">{data.duration}</span>}
      </div>
      <p className="gi-subtitle mx-1.5 mt-2 px-4 pb-3 text-sm">{data.chapter}</p>
    </div>
  );
}

export function BranchQuestNode({ data }: { data: CanvasQuestData }) {
  // 侧脸头像锚定标题条底边：硬切的底缘与条底齐平，只有头部探出上沿（对照游戏「旅行历程」）
  const showAvatar = data.type === 'story' && !!data.avatar;
  return (
    <div className="glow-hover w-[360px] cursor-pointer pb-2">
      <div className={`title-bar flex items-center gap-3 py-2.5 pr-3.5 ${showAvatar ? 'pl-[74px]' : 'pl-3.5'} ${data.type === 'world' ? 'title-bar-accent-blue' : ''}`}>
        {showAvatar && (
          <img src={sitePath(data.avatar)} alt="" data-testid="side-avatar"
            className="absolute bottom-0 left-2 z-10 h-[54px] w-[54px] object-contain object-bottom drop-shadow-[0_2px_4px_rgba(10,12,40,.55)]" />
        )}
        <span className="min-w-0 flex-1 truncate font-semibold tracking-wide">{data.title}</span>
        {data.duration && <span className="relative z-10 shrink-0 text-xs text-ink-soft">{data.duration}</span>}
      </div>
      <p className="gi-subtitle mt-1.5 px-3.5 text-xs">{data.chapter}</p>
      {data.note && <p className="px-3.5 pt-1 text-xs text-[#ffd98a]">{data.note}</p>}
    </div>
  );
}

/* 跨版本任务线幽灵节点：虚线胶囊，点击由 <a> 原生跳转到目标版本并携带 focus 参数 */
export function SeriesLinkNode({ data }: { data: SeriesLinkData }) {
  return (
    <a
      href={sitePath(`/versions/${data.targetVersion}?focus=${data.targetQuestId}`)}
      className="glow-hover block w-[260px] cursor-pointer rounded-full border border-dashed border-[#7aa0d9]/70 bg-[#101622]/85 px-4 py-2 text-center text-xs tracking-wide text-[#a9c3ea]"
    >
      {data.label}
    </a>
  );
}

/* React Flow 包装：隐形连接点 + 顶部菱形接头（连线交点装饰） */
const handleStyle = { opacity: 0 } as const;

function ArchonFlowNode({ data }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <ArchonQuestNode data={data as unknown as CanvasQuestData} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
      <Handle type="source" position={Position.Bottom} id="down" style={handleStyle} />
    </>
  );
}
function BranchFlowNode({ data }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <span className="gi-joint absolute -top-[3px] left-1/2 z-10 -translate-x-1/2" aria-hidden="true" />
      <BranchQuestNode data={data as unknown as CanvasQuestData} />
      <Handle type="source" position={Position.Bottom} id="down" style={handleStyle} />
    </>
  );
}

function SeriesLinkFlowNode({ data }: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <span className="gi-joint absolute -top-[3px] left-1/2 z-10 -translate-x-1/2" aria-hidden="true" />
      <SeriesLinkNode data={data as unknown as SeriesLinkData} />
      <Handle type="source" position={Position.Bottom} id="down" style={handleStyle} />
    </>
  );
}

export const nodeTypes = { archon: ArchonFlowNode, branch: BranchFlowNode, seriesLink: SeriesLinkFlowNode };

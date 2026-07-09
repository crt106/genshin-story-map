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
          <img src={sitePath(data.cover)} alt={data.title} className="gi-media h-[250px] w-full object-cover" />
        ) : (
          <div data-testid="cover-placeholder"
            className="gi-media gi-placeholder flex h-[250px] w-full items-center justify-center text-6xl">
            ❖
          </div>
        )}
      </div>
      <div className="title-bar mx-1.5 mt-2.5 flex items-center justify-between px-4 py-2.5">
        <span className="text-[15px] font-semibold tracking-wide">{data.title}</span>
        {data.duration && <span className="relative z-10 text-xs text-[#9a8a64]">{data.duration}</span>}
      </div>
      <p className="gi-subtitle mt-2 px-2.5 pb-3 text-sm">{data.chapter}</p>
    </div>
  );
}

export function BranchQuestNode({ data }: { data: CanvasQuestData }) {
  // 侧脸头像锚定标题条底边：硬切的底缘与条底齐平，只有头部探出上沿（对照游戏「旅行历程」）
  const showAvatar = data.type === 'story' && !!data.avatar;
  return (
    <div className="glow-hover w-[360px] cursor-pointer pb-2">
      <div className={`title-bar flex items-center gap-2.5 py-2.5 pr-3.5 ${showAvatar ? 'pl-[64px]' : 'pl-3.5'} ${data.type === 'world' ? 'border-l-[#7aa0d9]' : ''}`}>
        {showAvatar && (
          <img src={sitePath(data.avatar)} alt="" data-testid="side-avatar"
            className="absolute bottom-0 left-2 z-10 h-[54px] w-[54px] object-contain object-bottom drop-shadow-[0_2px_4px_rgba(10,12,40,.55)]" />
        )}
        <span className="font-semibold tracking-wide">{data.title}</span>
        {data.duration && <span className="relative z-10 ml-auto text-xs text-[#9a8a64]">{data.duration}</span>}
      </div>
      <p className="gi-subtitle mt-1.5 px-1 text-xs">{data.chapter}</p>
      {data.note && <p className="px-1 pt-1 text-xs text-[#ffd98a]">{data.note}</p>}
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

import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { CanvasQuestData } from '@/lib/canvas-types';

export function ArchonQuestNode({ data }: { data: CanvasQuestData }) {
  return (
    <div className="card-corners glow-hover w-[480px] cursor-pointer p-2">
      <span className="corner-b" />
      {data.cover ? (
        <img src={data.cover} alt={data.title} className="h-[240px] w-full rounded-sm object-cover" />
      ) : (
        <div data-testid="cover-placeholder"
          className="flex h-[240px] w-full items-center justify-center rounded-sm bg-white/10 text-5xl text-white/25">
          ❖
        </div>
      )}
      <div className="title-bar mt-1 flex items-center justify-between rounded-sm px-3 py-2">
        <span className="font-semibold">{data.title}</span>
        {data.duration && <span className="text-xs text-[#8a7a55]">{data.duration}</span>}
      </div>
      <p className="mt-1 px-1 text-sm text-white/85">{data.chapter}</p>
    </div>
  );
}

export function BranchQuestNode({ data }: { data: CanvasQuestData }) {
  return (
    <div className="glow-hover w-[360px] cursor-pointer">
      <div className={`title-bar flex items-center gap-2 rounded-sm px-3 py-2 ${data.type === 'world' ? 'border-l-[#7aa0d9]' : ''}`}>
        {data.avatar && <img src={data.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />}
        <span className="font-semibold">{data.title}</span>
        {data.duration && <span className="ml-auto text-xs text-[#8a7a55]">{data.duration}</span>}
      </div>
      <p className="mt-1 px-1 text-xs text-white/85">{data.chapter}</p>
      {data.note && <p className="px-1 text-xs text-gold">{data.note}</p>}
    </div>
  );
}

/* React Flow 包装：加连接点（隐形，仅供边定位） */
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
      <BranchQuestNode data={data as unknown as CanvasQuestData} />
    </>
  );
}

export const nodeTypes = { archon: ArchonFlowNode, branch: BranchFlowNode };

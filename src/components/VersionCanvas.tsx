import { useCallback, useState } from 'react';
import { ReactFlow, Background, BackgroundVariant, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { nodeTypes } from '@/components/canvas-nodes';
import { QuestPanel } from '@/components/quest-panel';
import { SpoilerProvider, SpoilerToggle } from '@/components/spoiler';

const edgeStyle = { stroke: 'rgba(255,255,255,.55)', strokeWidth: 1.5 };

export default function VersionCanvas({ quests }: { quests: CanvasQuestData[] }) {
  const { nodes, edges } = layoutVersionCanvas(quests);
  const [selected, setSelected] = useState<CanvasQuestData | null>(null);
  const onNodeClick = useCallback((_: unknown, node: Node) =>
    setSelected(node.data as unknown as CanvasQuestData), []);

  // 分支节点通过锚点下方的 'down' handle 垂直引出，避免绕过卡片右侧
  const branchIds = new Set(nodes.filter((n) => n.type === 'branch').map((n) => n.id));

  return (
    <SpoilerProvider>
      <div className="absolute left-4 top-4 z-20"><SpoilerToggle /></div>
      <div className="h-[calc(100vh-120px)] w-full">
        <ReactFlow
          nodes={nodes}
          edges={edges.map((e) => ({
            ...e, type: 'smoothstep', style: edgeStyle,
            ...(branchIds.has(e.target) ? { sourceHandle: 'down' } : {}),
          }))}
          nodeTypes={nodeTypes}
          nodesDraggable={false} nodesConnectable={false} elementsSelectable
          fitView minZoom={0.2} maxZoom={1.5}
          onNodeClick={onNodeClick}
          proOptions={{ hideAttribution: false }}
        >
          <Background variant={BackgroundVariant.Dots} color="rgba(255,255,255,.12)" gap={32} />
        </ReactFlow>
      </div>
      <QuestPanel quest={selected} onClose={() => setSelected(null)} />
    </SpoilerProvider>
  );
}

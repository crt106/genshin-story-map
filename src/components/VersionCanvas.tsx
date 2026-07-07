import { useCallback, useMemo, useState } from 'react';
import { ReactFlow, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { nodeTypes } from '@/components/canvas-nodes';
import { QuestPanel } from '@/components/quest-panel';
import { SpoilerProvider } from '@/components/spoiler';

const edgeStyle = { stroke: 'rgba(255,255,255,.6)', strokeWidth: 1.25 };

export default function VersionCanvas({ quests }: { quests: CanvasQuestData[] }) {
  const { nodes, edges } = useMemo(() => layoutVersionCanvas(quests), [quests]);
  const [selected, setSelected] = useState<CanvasQuestData | null>(null);
  const onNodeClick = useCallback((_: unknown, node: Node) =>
    setSelected(node.data as unknown as CanvasQuestData), []);

  // 分支中心已与锚点中心对齐（布局引擎保证），直线边即为垂直干线
  const styledEdges = useMemo(() => {
    const branchIds = new Set(nodes.filter((n) => n.type === 'branch').map((n) => n.id));
    return edges.map((e) => ({
      ...e, type: 'straight', style: edgeStyle,
      ...(branchIds.has(e.target) ? { sourceHandle: 'down' } : {}),
    }));
  }, [nodes, edges]);

  return (
    <SpoilerProvider>
      <div className="h-[calc(100vh-120px)] w-full">
        <ReactFlow
          nodes={nodes}
          edges={styledEdges}
          nodeTypes={nodeTypes}
          nodesDraggable={false} nodesConnectable={false} elementsSelectable
          fitView minZoom={0.2} maxZoom={1.5}
          onNodeClick={onNodeClick}
          proOptions={{ hideAttribution: false }}
        />
      </div>
      <QuestPanel quest={selected} onClose={() => setSelected(null)} />
    </SpoilerProvider>
  );
}

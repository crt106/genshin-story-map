import { useCallback, useMemo, useState } from 'react';
import { ReactFlow, type Node, type ReactFlowInstance } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { nodeTypes } from '@/components/canvas-nodes';
import { QuestPanel } from '@/components/quest-panel';
import { SpoilerProvider } from '@/components/spoiler';

const edgeStyle = { stroke: 'rgba(255,255,255,.6)', strokeWidth: 1.25 };
const seriesEdgeStyle = { stroke: 'rgba(122,160,217,.85)', strokeWidth: 1.25, strokeDasharray: '6 4' };

export default function VersionCanvas({ quests }: { quests: CanvasQuestData[] }) {
  const { nodes, edges } = useMemo(() => layoutVersionCanvas(quests), [quests]);
  const [selected, setSelected] = useState<CanvasQuestData | null>(null);
  // 跨版本跳转落地：?focus=<questId> 时居中、高亮并直接打开详情面板
  const [focusId] = useState(() =>
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('focus'));

  const onNodeClick = useCallback((_: unknown, node: Node) => {
    if (node.type === 'seriesLink') return; // 幽灵节点自身是 <a>，交给浏览器跳转
    setSelected(node.data as unknown as CanvasQuestData);
  }, []);

  const flowNodes = useMemo(
    // 仅高亮真实任务节点，排除幽灵（seriesLink）节点，避免手工构造 URL 命中幽灵节点
    () => nodes.map((n) => (n.id === focusId && n.type !== 'seriesLink' ? { ...n, className: 'focus-pulse' } : n)),
    [nodes, focusId]);

  const styledEdges = useMemo(() => {
    const branchIds = new Set(nodes.filter((n) => n.type === 'branch').map((n) => n.id));
    return edges.map((e) => {
      if (e.kind === 'series') {
        return { ...e, type: 'straight', style: seriesEdgeStyle, sourceHandle: 'down' };
      }
      return { ...e, type: 'straight', style: edgeStyle, ...(branchIds.has(e.target) ? { sourceHandle: 'down' } : {}) };
    });
  }, [nodes, edges]);

  const onInit = useCallback((inst: ReactFlowInstance) => {
    if (!focusId) return;
    // 排除幽灵（seriesLink）节点，防止把 SeriesLinkData 误当 QuestData 灌进详情面板
    const n = nodes.find((x) => x.id === focusId && x.type !== 'seriesLink');
    if (!n) return;
    inst.setCenter(n.position.x + 180, n.position.y + 60, { zoom: 1, duration: 600 });
    setSelected(n.data as CanvasQuestData);
  }, [focusId, nodes]);

  return (
    <SpoilerProvider>
      <div className="h-[calc(100vh-120px)] w-full">
        <ReactFlow
          nodes={flowNodes}
          edges={styledEdges}
          nodeTypes={nodeTypes}
          nodesDraggable={false} nodesConnectable={false} elementsSelectable
          fitView minZoom={0.2} maxZoom={1.5}
          onInit={onInit}
          onNodeClick={onNodeClick}
          proOptions={{ hideAttribution: false }}
        />
      </div>
      <QuestPanel quest={selected} onClose={() => setSelected(null)} />
    </SpoilerProvider>
  );
}

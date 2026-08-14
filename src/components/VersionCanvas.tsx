import { useCallback, useEffect, useMemo, useRef, useState, type WheelEvent as ReactWheelEvent } from 'react';
import { ReactFlow, type Node, type ReactFlowInstance } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layoutVersionCanvas } from '@/lib/canvas-layout';
import type { CanvasQuestData } from '@/lib/canvas-types';
import { nodeTypes } from '@/components/canvas-nodes';
import { MobileVersionTimeline } from '@/components/mobile-version-timeline';
import { QuestPanel } from '@/components/quest-panel';
import { SpoilerProvider } from '@/components/spoiler';

const edgeStyle = { stroke: 'rgba(255,255,255,.6)', strokeWidth: 1.25 };
const activeEdgeStyle = { stroke: 'rgba(255,220,145,.95)', strokeWidth: 2 };
const seriesEdgeStyle = { stroke: 'rgba(122,160,217,.85)', strokeWidth: 1.25, strokeDasharray: '6 4' };
const MOBILE_QUERY = '(max-width: 767px)';

function readFocusId() {
  if (typeof window === 'undefined') return null;
  const url = new URL(window.location.href);
  return url.searchParams.get('focus') ?? (url.hash ? url.hash.slice(1) : null);
}

function nodeCenter(node: Node) {
  const width = node.type === 'archon' ? 480 : node.type === 'seriesLink' ? 260 : 360;
  const height = node.type === 'archon' ? 330 : 84;
  return { x: node.position.x + width / 2, y: node.position.y + height / 2 };
}

function useMobileLayout() {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const update = () => setMobile(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return mobile;
}

export default function VersionCanvas({ quests }: { quests: CanvasQuestData[] }) {
  const { nodes, edges } = useMemo(() => layoutVersionCanvas(quests), [quests]);
  const orderedQuests = useMemo(() => [...quests].sort((a, b) => a.order - b.order), [quests]);
  const [focusId] = useState(readFocusId);
  const [selected, setSelected] = useState<CanvasQuestData | null>(null);
  const [activeId, setActiveId] = useState(() => focusId ?? orderedQuests[0]?.id ?? null);
  const flowRef = useRef<ReactFlowInstance | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const isMobile = useMobileLayout();

  const centerNode = useCallback((id: string, openPanel: boolean, duration = 520) => {
    const instance = flowRef.current;
    const node = nodes.find((item) => item.id === id && item.type !== 'seriesLink');
    if (!instance || !node) return;
    const center = nodeCenter(node as Node);
    const zoom = Math.max(0.82, Math.min(instance.getZoom(), 1));
    const panelOffset = openPanel ? 185 / zoom : 0;
    instance.setCenter(center.x + panelOffset, center.y, { zoom, duration });
  }, [nodes]);

  const selectQuest = useCallback((quest: CanvasQuestData) => {
    setActiveId(quest.id);
    setSelected(quest);
    centerNode(quest.id, true);
  }, [centerNode]);

  const closePanel = useCallback(() => {
    setSelected(null);
    if (activeId) window.setTimeout(() => centerNode(activeId, false, 260), 220);
  }, [activeId, centerNode]);

  const onNodeClick = useCallback((_: unknown, node: Node) => {
    if (node.type === 'seriesLink') return;
    selectQuest(node.data as unknown as CanvasQuestData);
  }, [selectQuest]);

  const flowNodes = useMemo(() => nodes.map((node) => {
    if (node.type === 'seriesLink') return node;
    const className = [
      node.id === focusId ? 'focus-pulse' : '',
      node.id === activeId ? 'journey-node-active' : '',
      node.id === selected?.id ? 'journey-node-selected' : '',
    ].filter(Boolean).join(' ');
    return { ...node, className };
  }), [nodes, focusId, activeId, selected]);

  const styledEdges = useMemo(() => {
    const branchIds = new Set(nodes.filter((node) => node.type === 'branch').map((node) => node.id));
    return edges.map((edge) => {
      const active = !!activeId && (edge.source === activeId || edge.target === activeId);
      const className = active ? 'journey-edge-active' : undefined;
      if (edge.kind === 'series') {
        return { ...edge, type: 'default', className, style: active ? activeEdgeStyle : seriesEdgeStyle, sourceHandle: 'down' };
      }
      return {
        ...edge,
        type: 'default',
        className,
        style: active ? activeEdgeStyle : edgeStyle,
        ...(branchIds.has(edge.target) ? { sourceHandle: 'down' } : {}),
      };
    });
  }, [nodes, edges, activeId]);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    flowRef.current = instance;
    const targetId = focusId ?? orderedQuests[0]?.id;
    if (!targetId) return;
    window.requestAnimationFrame(() => {
      const target = nodes.find((node) => node.id === targetId && node.type !== 'seriesLink');
      if (!target) return;
      const center = nodeCenter(target as Node);
      const openPanel = !!focusId;
      instance.setCenter(center.x + (openPanel ? 205 : 0), center.y, { zoom: 0.9, duration: 650 });
      setActiveId(targetId);
      if (openPanel) setSelected(target.data as unknown as CanvasQuestData);
    });
  }, [focusId, nodes, orderedQuests]);

  const syncNearestNode = useCallback(() => {
    if (selected || !flowRef.current || !canvasRef.current || orderedQuests.length === 0) return;
    const { x, y, zoom } = flowRef.current.getViewport();
    const bounds = canvasRef.current.getBoundingClientRect();
    const worldCenter = { x: (bounds.width / 2 - x) / zoom, y: (bounds.height / 2 - y) / zoom };
    let nearest = nodes.find((node) => node.id === orderedQuests[0].id)!;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const node of nodes) {
      if (node.type === 'seriesLink') continue;
      const center = nodeCenter(node as Node);
      const distance = Math.hypot(center.x - worldCenter.x, (center.y - worldCenter.y) * 0.7);
      if (distance < nearestDistance) {
        nearest = node;
        nearestDistance = distance;
      }
    }
    if (nearest) setActiveId(nearest.id);
  }, [nodes, orderedQuests, selected]);

  const handleWheel = useCallback((event: ReactWheelEvent<HTMLDivElement>) => {
    if (event.ctrlKey || !flowRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    flowRef.current.panBy({ x: -delta * 0.72, y: 0 });
  }, []);

  const showOverview = useCallback(() => {
    setSelected(null);
    flowRef.current?.fitView({ padding: 0.12, maxZoom: 0.72, duration: 520 });
  }, []);

  useEffect(() => {
    if (!isMobile || !focusId) return;
    const quest = orderedQuests.find((item) => item.id === focusId);
    if (!quest) return;
    setActiveId(quest.id);
    setSelected(quest);
    window.setTimeout(() => document.getElementById(quest.id)?.scrollIntoView({ block: 'center' }), 80);
  }, [isMobile, focusId, orderedQuests]);

  return (
    <SpoilerProvider>
      {isMobile ? (
        <MobileVersionTimeline
          quests={orderedQuests}
          activeId={activeId}
          onActiveChange={setActiveId}
          onSelect={selectQuest}
        />
      ) : (
        <div ref={canvasRef} className="version-canvas-shell w-full" onWheelCapture={handleWheel}>
          <ReactFlow
            nodes={flowNodes}
            edges={styledEdges}
            nodeTypes={nodeTypes}
            nodesDraggable={false}
            nodesConnectable={false}
            nodesFocusable
            edgesFocusable={false}
            elementsSelectable
            minZoom={0.35}
            maxZoom={1.35}
            zoomOnScroll={false}
            zoomOnPinch
            panOnDrag
            onlyRenderVisibleElements
            onInit={onInit}
            onMoveEnd={syncNearestNode}
            onNodeClick={onNodeClick}
            onPaneClick={() => selected && closePanel()}
            proOptions={{ hideAttribution: false }}
          />
          <div className="journey-navigator" aria-label="任务历程导航">
            <div className="journey-nav-tools" aria-label="画布缩放">
              <button
                type="button"
                className="journey-nav-icon"
                aria-label="缩小画布"
                title="缩小"
                onClick={() => flowRef.current?.zoomOut({ duration: 180 })}
              >
                −
              </button>
              <button type="button" className="journey-nav-command" onClick={showOverview}>全景</button>
              <button
                type="button"
                className="journey-nav-icon"
                aria-label="放大画布"
                title="放大"
                onClick={() => flowRef.current?.zoomIn({ duration: 180 })}
              >
                +
              </button>
            </div>
            <div className="journey-rail gi-scroll">
              {orderedQuests.map((quest, index) => (
                <button
                  key={quest.id}
                  type="button"
                  className={`journey-rail-stop ${quest.id === activeId ? 'is-active' : ''}`}
                  aria-label={`定位到 ${quest.title}`}
                  aria-current={quest.id === activeId ? 'step' : undefined}
                  title={`${index + 1}. ${quest.title}`}
                  onClick={() => {
                    setSelected(null);
                    setActiveId(quest.id);
                    centerNode(quest.id, false);
                  }}
                >
                  <span>{index + 1}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="journey-nav-command"
              disabled={!activeId}
              onClick={() => activeId && centerNode(activeId, false)}
            >
              定位
            </button>
          </div>
        </div>
      )}
      <QuestPanel quest={selected} onClose={closePanel} />
    </SpoilerProvider>
  );
}

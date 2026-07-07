import { useEffect, useRef } from 'react';
import cytoscape, { type ElementDefinition, type Stylesheet } from 'cytoscape';

const COLORS = { character: '#e2b563', quest: '#8fb0f0', foreshadow: '#e8907e' } as const;
const SHAPES = { character: 'ellipse', quest: 'round-rectangle', foreshadow: 'diamond' } as const;
const SIZES = { character: 40, quest: 34, foreshadow: 34 } as const;

export default function ConnectionsGraph({ elements }: { elements: ElementDefinition[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const kind = (el: cytoscape.NodeSingular) => el.data('kind') as keyof typeof COLORS;
    const style: Stylesheet[] = [
      { selector: 'node', style: {
        label: 'data(label)',
        color: 'rgba(255,255,255,.92)',
        'font-size': 12,
        'font-family': 'MiSans, PingFang SC, Microsoft YaHei, sans-serif',
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'text-wrap': 'wrap',
        'text-max-width': '140',
        'text-outline-color': '#232858',
        'text-outline-width': 2,
        'text-outline-opacity': 0.85,
        shape: (el: cytoscape.NodeSingular) => SHAPES[kind(el)],
        width: (el: cytoscape.NodeSingular) => SIZES[kind(el)],
        height: (el: cytoscape.NodeSingular) => SIZES[kind(el)],
        'background-color': (el: cytoscape.NodeSingular) => COLORS[kind(el)],
        'background-opacity': 0.95,
        'border-width': 2,
        'border-color': 'rgba(255,255,255,.75)',
        'border-opacity': 0.8,
        'underlay-color': (el: cytoscape.NodeSingular) => COLORS[kind(el)],
        'underlay-opacity': 0,
        'underlay-padding': 8,
        'underlay-shape': (el: cytoscape.NodeSingular) =>
          kind(el) === 'character' ? 'ellipse' : 'round-rectangle',
        'transition-property': 'underlay-opacity, border-color',
        'transition-duration': 150,
      } },
      { selector: 'node:active, node.hover', style: {
        'underlay-opacity': 0.35,
        'border-color': '#ffffff',
      } },
      { selector: 'edge', style: {
        width: 1.4,
        'line-color': 'rgba(255,255,255,.3)',
        'curve-style': 'unbundled-bezier',
        'line-cap': 'round',
      } },
      { selector: 'edge.hover', style: { 'line-color': 'rgba(226,181,99,.85)', width: 2 } },
    ] as Stylesheet[];

    const cy = cytoscape({
      container: ref.current,
      elements,
      style,
      layout: {
        name: 'cose',
        animate: false,
        padding: 80,
        nodeRepulsion: () => 400000,
        idealEdgeLength: () => 140,
        componentSpacing: 150,
        nodeOverlap: 30,
      } as cytoscape.LayoutOptions,
      wheelSensitivity: 0.3,
    });
    cy.on('tap', 'node', (e) => { window.location.href = e.target.data('href'); });
    cy.on('mouseover', 'node', (e) => {
      e.target.addClass('hover');
      e.target.connectedEdges().addClass('hover');
      if (ref.current) ref.current.style.cursor = 'pointer';
    });
    cy.on('mouseout', 'node', (e) => {
      e.target.removeClass('hover');
      e.target.connectedEdges().removeClass('hover');
      if (ref.current) ref.current.style.cursor = '';
    });
    return () => cy.destroy();
  }, [elements]);
  return <div ref={ref} className="h-[calc(100vh-170px)] w-full" />;
}

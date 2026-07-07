import { useEffect, useRef } from 'react';
import cytoscape, { type ElementDefinition, type Stylesheet } from 'cytoscape';

const COLORS = { character: '#d9b96a', quest: '#7aa0d9', foreshadow: '#d97a7a' } as const;

export default function ConnectionsGraph({ elements }: { elements: ElementDefinition[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const style: Stylesheet[] = [
      { selector: 'node', style: {
        label: 'data(label)', color: '#fff', 'font-size': 12, 'text-valign': 'bottom', 'text-margin-y': 6,
        width: 28, height: 28, 'background-color': (el: cytoscape.NodeSingular) => COLORS[el.data('kind') as keyof typeof COLORS],
      } },
      { selector: 'edge', style: { width: 1.5, 'line-color': 'rgba(255,255,255,.35)', 'curve-style': 'bezier' } },
    ] as Stylesheet[];
    const cy = cytoscape({
      container: ref.current,
      elements,
      style,
      layout: { name: 'cose', animate: false },
    });
    cy.on('tap', 'node', (e) => { window.location.href = e.target.data('href'); });
    return () => cy.destroy();
  }, [elements]);
  return <div ref={ref} className="h-[calc(100vh-160px)] w-full" />;
}

/** edges: [from, to]，即 from 依赖 to。返回一条环路径（首尾同点）或 null。 */
export function findCycle(edges: Array<[string, string]>): string[] | null {
  const adj = new Map<string, string[]>();
  for (const [from, to] of edges) {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from)!.push(to);
  }
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];

  function dfs(node: string): string[] | null {
    state.set(node, 'visiting');
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      if (state.get(next) === 'visiting') {
        return [...stack.slice(stack.indexOf(next)), next];
      }
      if (!state.has(next)) {
        const found = dfs(next);
        if (found) return found;
      }
    }
    stack.pop();
    state.set(node, 'done');
    return null;
  }

  for (const node of adj.keys()) {
    if (!state.has(node)) {
      const found = dfs(node);
      if (found) return found;
    }
  }
  return null;
}

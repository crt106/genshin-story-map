import { describe, it, expect } from 'vitest';
import { findCycle } from '@/lib/graph-check';

describe('findCycle', () => {
  it('无环图返回 null', () => {
    expect(findCycle([['a', 'b'], ['b', 'c']])).toBeNull();
  });
  it('检出环并返回路径', () => {
    const cycle = findCycle([['a', 'b'], ['b', 'c'], ['c', 'a']]);
    expect(cycle).not.toBeNull();
    expect(new Set(cycle!)).toEqual(new Set(['a', 'b', 'c']));
  });
  it('自环也算环', () => {
    expect(findCycle([['a', 'a']])).toEqual(['a', 'a']);
  });
});

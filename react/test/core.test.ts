import { describe, expect, it } from 'vitest';
import { filterItems, findTrigger, mentionsIn } from '../src';

const at = { char: '@', items: [] };
const slash = { char: '/', items: [], startOnly: true };

describe('findTrigger', () => {
  it('finds a mention being typed at the caret', () => {
    expect(findTrigger('fix @ag', 7, [at])).toMatchObject({ start: 4, query: 'ag' });
  });
  it('needs a space or the start before the trigger', () => {
    expect(findTrigger('me@ag', 5, [at])).toBeNull();
    expect(findTrigger('@ag', 3, [at])).toMatchObject({ start: 0, query: 'ag' });
  });
  it('closes once the query has a space', () => {
    expect(findTrigger('@agent one', 10, [at])).toBeNull();
  });
  it('only opens slash commands at the start when startOnly', () => {
    expect(findTrigger('/rev', 4, [slash])).toMatchObject({ query: 'rev' });
    expect(findTrigger('run /rev', 8, [slash])).toBeNull();
  });
  it('ignores paths with slashes inside words', () => {
    expect(findTrigger('src/x', 5, [{ char: '/', items: [] }])).toBeNull();
  });
});

describe('filterItems', () => {
  const items = [{ id: 'a1', label: 'agent-1' }, { id: 'rev', label: 'review', description: 'agent docs' }, { id: 'b', label: 'build-agent' }];
  it('ranks prefix matches before contains', () => {
    expect(filterItems(items, 'agent').map(i => i.id)).toEqual(['a1', 'rev', 'b']);
  });
  it('respects the limit', () => { expect(filterItems(items, '', 2)).toHaveLength(2); });
});

describe('mentionsIn', () => {
  it('keeps mentions whose text is still there, once each', () => {
    const m = [{ id: 'a1', label: 'agent-1', kind: 'agent', trigger: '@' }, { id: 'a1', label: 'agent-1', kind: 'agent', trigger: '@' }, { id: 'x', label: 'gone', kind: 'agent', trigger: '@' }];
    expect(mentionsIn('ask @agent-1 now', m).map(x => x.id)).toEqual(['a1']);
  });
});

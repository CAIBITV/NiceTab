// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import type { TagItem } from '~/entrypoints/types';
import type { TreeDataNodeUnion } from '../types';
import { checkAllowDrop, getDefaultTag, getTreeData, resolveTreeDrop } from '../utils';

const group = (groupId: string) => ({
  groupId,
  groupName: groupId,
  createTime: '',
  tabList: [],
});
const tag = (tagId: string, ids: string[], isRoot = false): TagItem => ({
  tagId,
  tagName: tagId,
  createTime: '',
  groupList: ids.map(group),
  ...(isRoot && { isRoot, static: true }),
});
const treeData = getTreeData([
  tag('0', ['r1', 'r2'], true),
  tag('A', ['a1', 'a2']),
  tag('B', []),
]);
// 展示顺序：r1、r2、A(a1, a2)、B
const displayPos: Record<string, string> = {
  r1: '0-0',
  r2: '0-1',
  A: '0-2',
  a1: '0-2-0',
  a2: '0-2-1',
  B: '0-3',
};
const nodes = new Map<string, TreeDataNodeUnion>();
for (const node of treeData) {
  const groups: TreeDataNodeUnion[] = node.children || [];
  for (const item of [node, ...groups]) nodes.set(String(item.key), item);
}
function drop(drag: string, target: string, offset: number) {
  const at = (key: string) => ({ ...nodes.get(key)!, pos: displayPos[key] });
  const result = resolveTreeDrop(treeData, {
    dragNode: at(drag),
    node: at(target),
    dropPosition: Number(displayPos[target].split('-').at(-1)) + offset,
  } as any);
  return {
    drag: result.dragNode.pos,
    key: result.node.key,
    type: result.node.type,
    pos: result.node.pos,
    dropPosition: result.dropPosition,
  };
}

it('分类中的标签组拖到一级标签组之后', () => {
  expect(drop('a2', 'r1', 1)).toEqual({
    drag: '0-1-1',
    key: 'r1',
    type: 'tabGroup',
    pos: '0-0-0',
    dropPosition: 1,
  });
});

it('一级标签组拖入分类', () => {
  expect(drop('r2', 'A', 0)).toEqual({
    drag: '0-0-1',
    key: 'A',
    type: 'tag',
    pos: '0-1',
    dropPosition: 1,
  });
});

it.each([-1, 1])('标签组拖到分类前后的空隙（%i）时移到一级末尾', offset => {
  expect(drop('a1', 'A', offset)).toEqual({
    drag: '0-1-0',
    key: '0',
    type: 'tag',
    pos: '0-0',
    dropPosition: 1,
  });
});

it('分类排序按存储位置换算，拖到最后一个一级标签组下方时成为首个分类', () => {
  expect(drop('A', 'B', 1)).toMatchObject({ drag: '0-1', pos: '0-2', dropPosition: 3 });
  expect(drop('B', 'r2', 1)).toMatchObject({ drag: '0-2', key: '0', dropPosition: 1 });
});

it('分类只能放到最后一个一级标签组下方', () => {
  const allow = (target: TreeDataNodeUnion, dropPosition: -1 | 0 | 1) =>
    checkAllowDrop?.({
      dragNode: nodes.get('B')!,
      dropNode: target,
      dropPosition,
    } as any);
  const last = { ...nodes.get('r2')!, isLastRootGroup: true } as TreeDataNodeUnion;
  expect(allow(last, 1)).toBe(true);
  expect(allow(last, 0)).toBe(false);
  expect(allow(nodes.get('r1')!, 1)).toBe(false);
});

it('一级为空时默认选中第一个分类', () => {
  expect(getDefaultTag(treeData).key).toBe('0');
  expect(getDefaultTag(getTreeData([tag('0', [], true), tag('A', [])])).key).toBe('A');
});

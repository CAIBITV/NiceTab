import type { TreeProps } from 'antd';

import { TagIcon, TabGroupIcon } from '~/entrypoints/common/components/TagIcons';
import {
  getLocaleMessages,
  getTagDisplayName,
  newCreateTime,
} from '~/entrypoints/common/utils';
import type { TagItem } from '~/entrypoints/types';

import type {
  TreeDataNodeUnion,
  TreeDataNodeTag,
  MoveDataProps,
  CascaderOption,
} from './types';

// 生成treeData
export const getTreeData = (tagList: TagItem[]): TreeDataNodeTag[] => {
  return tagList.map(tag => ({
    type: 'tag',
    key: tag.tagId,
    title: tag.tagName,
    isLeaf: false,
    disableCheckbox: !tag.groupList?.length,
    icon: <TagIcon icon={tag.icon} isLocked={tag.isLocked} />,
    originData: { ...tag, createTime: newCreateTime(tag.createTime) },
    children: tag?.groupList?.map(group => {
      return {
        type: 'tabGroup',
        parentKey: tag.tagId,
        parentData: { isLocked: tag.isLocked, isStarred: tag.isStarred },
        key: group.groupId,
        title: group.groupName,
        isLeaf: true,
        icon: (
          <TabGroupIcon
            icon={group.icon}
            isLocked={group.isLocked}
            isStarred={group.isStarred}
          />
        ),
        originData: { ...group, createTime: newCreateTime(group.createTime) },
      };
    }),
  }));
};

// 获取当前分类下的标签组和标签组页数量
export const getSelectedCounts = (tag: TagItem) => {
  const groupCount = tag?.groupList?.length || 0;
  let tabCount = 0;
  tag?.groupList?.forEach(group => {
    tabCount += group.tabList?.length || 0;
  });
  return { groupCount, tabCount };
};

// 判断能否拖拽到节点上
export const checkAllowDrop: TreeProps<TreeDataNodeUnion>['allowDrop'] = ({
  dragNode,
  dropNode,
  dropPosition,
}) => {
  // console.log('checkAllowDrop--dragNode', dragNode)
  // console.log('checkAllowDrop--dropNode', dropNode)
  // console.log('checkAllowDrop--dropPosition', dropPosition)

  // dropPosition = 0 时表示，拖放到目标 node 的子集
  // dropPosition = 1 时表示，拖放到目标 node 的同级之后
  // dropPosition = -1 时表示，拖放到目标 node 的同级之前
  return (
    (dragNode.type === 'tabGroup' && dropNode.type === 'tabGroup') ||
    (dragNode.type === 'tag' && dropNode.type === 'tag' && dropPosition !== 0) ||
    // 分类的前后间隙属于一级，标签组放到间隙中时移到一级
    (dragNode.type === 'tabGroup' && dropNode.type === 'tag') ||
    // 分类排在一级标签组之后，拖到最后一个一级标签组下方时成为首个分类
    (dragNode.type === 'tag' &&
      dropNode.type === 'tabGroup' &&
      !!dropNode.isLastRootGroup &&
      dropPosition === 1)
  );
};

type TreeDropInfo = Parameters<NonNullable<TreeProps<TreeDataNodeUnion>['onDrop']>>[0];
// 目录树把一级标签组和分类平铺展示，搜索时还会隐藏部分节点。
// 写入存储前，将展示位置换算为完整 treeData（分类 > 标签组）中的位置。
export function resolveTreeDrop(
  treeData: TreeDataNodeTag[],
  info: TreeDropInfo,
): TreeDropInfo {
  const { dragNode, node } = info;
  const lastIndex = (pos: string) => Number(pos.split('-').at(-1));
  const getIndexes = (target: TreeDataNodeUnion) => {
    if (target.type === 'tag') return [treeData.findIndex(t => t.key === target.key)];
    const tagIndex = treeData.findIndex(t => t.key === target.parentKey);
    const groupIndex =
      target.mergeIndex ??
      treeData[tagIndex]?.children?.findIndex(g => g.key === target.originData.groupId) ??
      -1;
    return [tagIndex, groupIndex];
  };
  const getPos = (indexes: number[]) => ['0', ...indexes].join('-');

  let target: TreeDataNodeUnion = node;
  let position = info.dropPosition - lastIndex(node.pos);
  const root = treeData.find(tag => tag.originData.isRoot);
  if (
    root &&
    ((dragNode.type === 'tabGroup' && node.type === 'tag' && position !== 0) ||
      (dragNode.type === 'tag' && node.type === 'tabGroup'))
  ) {
    target = root;
    position = 1;
  }

  const targetIndexes = getIndexes(target);
  return {
    ...info,
    dragNode: { ...dragNode, pos: getPos(getIndexes(dragNode)) },
    node: { ...node, ...target, pos: getPos(targetIndexes) } as TreeDropInfo['node'],
    dropPosition: targetIndexes[targetIndexes.length - 1] + position,
  };
}

// 取首个可见字符，由多个码点组成的表情视为一个字符
export function getFirstGrapheme(text: string): string {
  const value = text.trim();
  if (!Intl.Segmenter) return Array.from(value)[0] || '';
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  return [...segmenter.segment(value)][0]?.segment || '';
}

// 默认选中的分类：一级没有标签组时，跳过界面上不可见的一级容器
export const getDefaultTag = (treeData: TreeDataNodeTag[]) =>
  treeData.find(tag => !tag.originData.isRoot || tag.children?.length) || treeData[0];

export function getMoveSource(moveData?: MoveDataProps) {
  const { tagId, groupId, sourceTagId, groupIds, tabs, selectedTabs } = moveData || {};
  if (groupIds?.length) return { type: 'tabGroups', groupIds } as const;
  if (tagId) return { type: 'tag', tagId } as const;
  if (groupId && tabs?.length)
    return { type: 'tabs', groupId, sourceTagId, tabs } as const;
  if (groupId) return { type: 'tabGroup', groupId } as const;
  if (selectedTabs?.length) return { type: 'batchTabs', tabs: selectedTabs } as const;
}

// 生成Cascader级联数据
export const getCascaderData = async (
  tagList: TagItem[],
  moveData?: MoveDataProps,
): Promise<CascaderOption[]> => {
  const localeMessage = await getLocaleMessages();
  const source = getMoveSource(moveData);
  const tagDisabled = (tag: TagItem) => {
    switch (source?.type) {
      case 'tag':
        return !!tag.isLocked || tag.tagId === source.tagId;
      case 'tabGroup':
        return (
          !!tag.isLocked || tag.groupList.some(group => group.groupId === source.groupId)
        );
      case 'tabs':
      case 'batchTabs':
        return false;
      default:
        return !!tag.isLocked;
    }
  };

  return tagList.map(tag => ({
    type: 'tag',
    value: tag.tagId,
    label: (
      <div className="cascader-label-custom cascader-label-tag">
        <TagIcon icon={tag.icon} isLocked={tag.isLocked} />
        <span className="label-name">
          {getTagDisplayName(
            tag,
            localeMessage?.['home.stagingArea'],
            localeMessage?.['home.rootLevel'],
          )}
        </span>
      </div>
    ),
    disabled: tagDisabled(tag),
    // isLeaf: false,
    originData: { ...tag },
    children: tag?.groupList?.map(group => {
      return {
        type: 'tabGroup',
        value: group.groupId,
        label: (
          <div className="cascader-label-custom cascader-label-group">
            <TabGroupIcon icon={group.icon} isLocked={group.isLocked} />
            <span className="label-name">{group.groupName}</span>
          </div>
        ),
        disabled:
          source?.type === 'tabs'
            ? group.groupId === source.groupId &&
              (!source.sourceTagId || tag.tagId === source.sourceTagId)
            : source?.type !== 'batchTabs',
        parentKey: tag.tagId,
        isLeaf: true,
        originData: { ...group },
      };
    }),
  }));
};

// 生成全量的Cascader级联数据，发送标签页时选择指定分类或者标签组
export const getTotalCascaderData = async (
  tagList: TagItem[],
): Promise<CascaderOption[]> => {
  const localeMessage = await getLocaleMessages();

  return tagList.map(tag => ({
    type: 'tag',
    value: tag.tagId,
    label: (
      <div className="cascader-label-custom cascader-label-tag">
        <TagIcon icon={tag.icon} isLocked={tag.isLocked} />
        <span className="label-name">
          {getTagDisplayName(
            tag,
            localeMessage?.['home.stagingArea'],
            localeMessage?.['home.rootLevel'],
          )}
        </span>
      </div>
    ),
    // isLeaf: false,
    originData: { ...tag },
    children: tag?.groupList?.map(group => {
      return {
        type: 'tabGroup',
        value: group.groupId,
        label: (
          <div className="cascader-label-custom cascader-label-group">
            <TabGroupIcon icon={group.icon} isLocked={group.isLocked} />
            <span className="label-name">{group.groupName}</span>
          </div>
        ),
        parentKey: tag.tagId,
        isLeaf: true,
        originData: { ...group },
      };
    }),
  }));
};

export default {
  getTreeData,
  getCascaderData,
};

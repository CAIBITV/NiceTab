import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing';
import { extContentImporter } from '~/entrypoints/common/utils/importExport';
import type { GroupItem, TagItem } from '~/entrypoints/types';
import { recycleUtils, settingsUtils, tabListUtils } from '../index';

const group = (groupId: string): GroupItem => ({
  groupId,
  groupName: groupId,
  createTime: '2025-01-01',
  tabList: [{ tabId: `t-${groupId}`, title: groupId, url: `https://${groupId}.test` }],
});
const tag = (
  tagName: string,
  groups: string[],
  extra: Partial<TagItem> = {},
): TagItem => ({
  tagId: `id-${tagName}`,
  tagName,
  createTime: '2025-01-01',
  groupList: groups.map(group),
  ...extra,
});
const legacy = (tagName: string, groups: string[]) =>
  tag(tagName, groups, { tagId: '0', static: true });
const root = (groups: string[]): TagItem => ({
  ...tabListUtils.createStagingAreaTag(),
  groupList: groups.map(group),
});
const summary = (list: TagItem[]) =>
  list.map(item => [
    item.isRoot ? '<root>' : item.tagName,
    ...item.groupList.map(g => g.groupName),
  ]);
const seed = (list: TagItem[]) => storage.setItem(tabListUtils.storageKey, list);
const stored = async () => (await storage.getItem<TagItem[]>(tabListUtils.storageKey))!;

// 测试中没有后台页，直接在当前上下文执行写入
tabListUtils.requestWrite = request => tabListUtils.applyTabListWrite(request);

beforeEach(async () => {
  fakeBrowser.reset();
  await settingsUtils.setSettings({
    ...settingsUtils.initialSettings,
    language: 'zh-CN',
  });
  await recycleUtils.setTagList([]);
});

describe('旧版中转站转换', () => {
  it('转为普通分类并保留标签组，只转换一次', async () => {
    await seed([legacy('本地', ['Go', 'GUI']), tag('OneTab', ['a'])]);
    const list = await tabListUtils.getTagList();
    expect(summary(list)).toEqual([['<root>'], ['本地', 'Go', 'GUI'], ['OneTab', 'a']]);
    expect(list[1].static).toBeUndefined();
    expect(list[1].tagId).not.toBe('0');
    expect(list[1].groupList).toEqual([group('Go'), group('GUI')]);
    expect(await stored()).toEqual(list);

    expect((await tabListUtils.getTagList())[1].tagId).toBe(list[1].tagId);
    expect(tabListUtils.countInfo).toEqual({ tagCount: 2, groupCount: 3, tabCount: 3 });
  });

  it('未使用过的空中转站不保留，改过名的保留', async () => {
    await seed([legacy('Staging Area', []), tag('A', ['a'])]);
    expect(summary(await tabListUtils.getTagList())).toEqual([['<root>'], ['A', 'a']]);
    await seed([legacy('本地', [])]);
    expect(summary(await tabListUtils.getTagList())).toEqual([['<root>'], ['本地']]);
  });

  it('转换后可删除且不会重新出现，内容进入回收站并能还原', async () => {
    await seed([legacy('本地', ['Go'])]);
    const [, local] = await tabListUtils.getTagList();
    await tabListUtils.removeTag(local.tagId);
    expect(summary(await tabListUtils.getTagList())).toEqual([['<root>']]);

    const [entry] = await recycleUtils.getTagList();
    expect(entry.tagName).toBe('本地');
    await recycleUtils.recoverTag(entry);
    expect(summary(await tabListUtils.getTagList())).toEqual([
      ['<root>'],
      ['本地', 'Go'],
    ]);
  });
});

it('新发送的标签页保存在一级，不进入已有分类', async () => {
  await seed([legacy('本地', ['Go']), tag('OneTab', ['a'])]);
  const tabs = [
    { id: 1, title: 'New', url: 'https://new.test' },
    { id: 2, title: 'New 2', url: 'https://new2.test' },
  ] as any[];
  const { tagId } = await tabListUtils.createTabs(tabs, {});
  expect(tagId).toBe('0');
  const list = await stored();
  expect(list[0].groupList).toHaveLength(1);
  expect(list[0].groupList[0].tabList.map(t => t.url)).toEqual([
    'https://new.test',
    'https://new2.test',
  ]);
  expect(summary(list.slice(1))).toEqual([
    ['本地', 'Go'],
    ['OneTab', 'a'],
  ]);
});

it('一级标签组删除后还原到一级', async () => {
  await seed([root(['x', 'y']), tag('A', [])]);
  await tabListUtils.removeTabGroup('0', 'x');
  expect(summary(await tabListUtils.getTagList())).toEqual([['<root>', 'y'], ['A']]);
  const [entry] = await recycleUtils.getTagList();
  await recycleUtils.recoverTag(entry);
  const [restored] = await tabListUtils.getTagList();
  expect(restored.groupList.map(g => g.groupId).sort()).toEqual(['x', 'y']);
});

describe('导入与同步', () => {
  it('同步转换前的远程数据时，按名称并入已转换的分类', async () => {
    const before = [legacy('本地', ['Go', 'GUI']), tag('OneTab', ['a'])];
    await seed(before);
    await tabListUtils.getTagList();
    await tabListUtils.importTags(
      extContentImporter.niceTab(JSON.stringify(before)),
      'merge',
    );
    const list = await stored();
    expect(list.map(t => (t.isRoot ? '<root>' : t.tagName))).toEqual([
      '<root>',
      '本地',
      'OneTab',
    ]);
    expect(list[0].groupList).toEqual([]);
    expect(list[1].groupList.map(g => g.groupName).sort()).toEqual(['GUI', 'Go']);
  });

  it.each(['merge', 'append', 'overwrite'])(
    '导出后以 %s 方式导入，一级标签组仍在一级',
    async mode => {
      await seed([root(['x']), tag('Staging Area', ['old'])]);
      const content = JSON.stringify(await tabListUtils.exportTags());
      await seed([root(['y']), tag('B', ['b'])]);
      await tabListUtils.importTags(extContentImporter.niceTab(content), mode);
      const list = await stored();
      expect(list.filter(t => t.isRoot)).toHaveLength(1);
      expect(list[0].tagId).toBe('0');
      const names = list[0].groupList.map(g => g.groupName).sort();
      expect(names).toEqual(mode === 'overwrite' ? ['x'] : ['x', 'y']);
      expect(
        list.find(t => !t.isRoot && t.tagName === 'Staging Area')?.groupList,
      ).toHaveLength(1);
    },
  );
});

it('自定义图标随导出、同步、删除和还原保留，冲突时以本地为准', async () => {
  const withIcons = (tagIcon?: string, groupIcon?: string) => [
    root([]),
    { ...tag('A', []), icon: tagIcon, groupList: [{ ...group('a'), icon: groupIcon }] },
  ];
  const icons = async () => {
    const item = (await stored()).find(t => t.tagName === 'A')!;
    return [item.icon, item.groupList[0].icon];
  };
  await seed(withIcons('📚', '⭐'));
  const content = JSON.stringify(await tabListUtils.exportTags());

  await seed(withIcons());
  await tabListUtils.importTags(extContentImporter.niceTab(content), 'merge');
  expect(await icons()).toEqual(['📚', '⭐']);

  await seed(withIcons('🔥', '💡'));
  await tabListUtils.importTags(extContentImporter.niceTab(content), 'merge');
  expect(await icons()).toEqual(['🔥', '💡']);

  await seed(withIcons('📚', '⭐'));
  await tabListUtils.getTagList();
  await tabListUtils.removeTag('id-A');
  // 删除分类时，回收站在后台写入
  await vi.waitFor(async () => expect(await recycleUtils.getTagList()).toHaveLength(1));
  const [entry] = await recycleUtils.getTagList();
  await recycleUtils.recoverTag(entry);
  expect(await icons()).toEqual(['📚', '⭐']);
});

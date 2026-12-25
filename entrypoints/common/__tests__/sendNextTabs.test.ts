import { beforeEach, describe, expect, it, vi } from 'vitest';
import { settingsUtils, tabListUtils } from '../storage';
import tabUtils from '../tabs';

type MockTab = {
  id: number;
  index: number;
  groupId: number;
  url: string;
  pinned?: boolean;
};

const ADMIN_URL = 'chrome-extension://nicetab/options.html';
const { state, removeTabs } = vi.hoisted(() => ({
  state: { tabs: [] as any[] },
  removeTabs: vi.fn(),
}));

vi.mock('wxt/browser', () => ({
  browser: {
    runtime: { getURL: (path: string) => 'chrome-extension://nicetab' + path },
    tabs: {
      query: vi.fn(async (info: { url?: string }) =>
        info.url ? state.tabs.filter(tab => tab.url.startsWith(ADMIN_URL)) : state.tabs,
      ),
      update: vi.fn(),
      remove: removeTabs,
    },
  },
}));
vi.mock('../storage', () => ({
  settingsUtils: { getSettings: vi.fn() },
  tabListUtils: { createTabs: vi.fn() },
  snapshotUtils: {},
  stateUtils: {},
}));
vi.mock('../contentUi', () => ({ ensureContentUi: vi.fn() }));
vi.mock('~/entrypoints/common/utils', () => ({
  objectToUrlParams: () => '',
  isDomainAllowed: (url: string, excluded: string) => !url.includes(excluded),
}));
vi.mock('~/entrypoints/common/locale', () => ({ getCustomLocaleMessages: vi.fn() }));

const tab = (id: number, groupId = -1, extra: Partial<MockTab> = {}): MockTab => ({
  id,
  index: id,
  groupId,
  url: `https://site${id}.test`,
  ...extra,
});
const sentIds = () =>
  vi.mocked(tabListUtils.createTabs).mock.calls.map(([tabs]) => tabs.map(t => t.id));

describe('点击图标依次发送标签页', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(settingsUtils.getSettings).mockResolvedValue({
      openAdminTabAfterSendTabs: false,
      closeTabsAfterSendTabs: false,
    });
    vi.mocked(tabListUtils.createTabs).mockResolvedValue({ tagId: 't', groupId: 'g' });
    removeTabs.mockImplementation(async (ids: number[]) => {
      state.tabs = state.tabs.filter(item => !ids.includes(item.id));
    });
  });

  it('按标签栏顺序每次只发送并关闭一段', async () => {
    state.tabs = [tab(1), tab(2), tab(3, 7), tab(4, 7), tab(5, 8), tab(6)];

    await tabUtils.sendNextTabs();
    expect(sentIds()).toEqual([[1, 2]]);
    expect(state.tabs.map(item => item.id)).toEqual([3, 4, 5, 6]);

    await tabUtils.sendNextTabs();
    await tabUtils.sendNextTabs();
    await tabUtils.sendNextTabs();
    await tabUtils.sendNextTabs();
    expect(sentIds()).toEqual([[1, 2], [3, 4], [5], [6]]);
  });

  it('连续点击时不会重复发送同一段', async () => {
    state.tabs = [tab(1), tab(2, 7), tab(3)];
    await Promise.all([tabUtils.sendNextTabs(), tabUtils.sendNextTabs()]);
    expect(sentIds()).toEqual([[1], [2]]);
    expect(state.tabs.map(item => item.id)).toEqual([3]);
  });

  it('跳过管理页、固定标签页和排除域名，整段不可发送时取下一段', async () => {
    vi.mocked(settingsUtils.getSettings).mockResolvedValue({
      openAdminTabAfterSendTabs: false,
      excludeDomainsForSending: 'site3.test',
    });
    state.tabs = [
      tab(1, -1, { url: `${ADMIN_URL}#/home` }),
      tab(2, -1, { pinned: true }),
      tab(3, 7),
      tab(4, 8),
    ];
    await tabUtils.sendNextTabs();
    expect(sentIds()).toEqual([[4]]);
    expect(state.tabs.map(item => item.id)).toEqual([1, 2, 3]);
  });

  it('保存失败时不关闭标签页，之后仍可重试', async () => {
    state.tabs = [tab(1)];
    vi.mocked(tabListUtils.createTabs).mockRejectedValueOnce(new Error('save failed'));
    await expect(tabUtils.sendNextTabs()).rejects.toThrow('save failed');
    expect(removeTabs).not.toHaveBeenCalled();

    await tabUtils.sendNextTabs();
    expect(removeTabs).toHaveBeenCalledWith([1]);
  });
});

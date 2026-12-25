// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { settingsUtils } from '~/entrypoints/common/storage';
import useAutoHibernate, { HIBERNATE_DELAY } from '../useAutoHibernate';

const discard = vi.fn();
const getCurrent = vi.fn();
let hidden = false;

function setHidden(value: boolean) {
  hidden = value;
  document.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
  vi.useFakeTimers();
  discard.mockReset().mockResolvedValue(undefined);
  getCurrent.mockReset().mockResolvedValue({ id: 1, active: false });
  Object.assign(browser.tabs, { discard, getCurrent });
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  vi.spyOn(settingsUtils, 'getSettings').mockResolvedValue({
    autoHibernateAdminTab: true,
  } as Awaited<ReturnType<typeof settingsUtils.getSettings>>);
  window.location.hash = '#/home?tagId=1';
  hidden = false;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('在后台停留到时间后休眠，提前切回则重新计时', async () => {
  renderHook(() => useAutoHibernate());
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY - 1);
  setHidden(false);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(discard).not.toHaveBeenCalled();
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(discard).toHaveBeenCalledWith(1);
});

it('仍是窗口的当前标签页时不休眠，切走后再休眠', async () => {
  getCurrent.mockResolvedValue({ id: 1, active: true });
  renderHook(() => useAutoHibernate());
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(getCurrent).toHaveBeenCalled();
  expect(discard).not.toHaveBeenCalled();
  getCurrent.mockResolvedValue({ id: 1, active: false });
  await vi.advanceTimersByTimeAsync(60 * 1000);
  expect(discard).toHaveBeenCalledTimes(1);
});

it.each(['#/settings', '#/sync', '#/import-export'])('停留在 %s 时不休眠', async hash => {
  window.location.hash = hash;
  renderHook(() => useAutoHibernate());
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(discard).not.toHaveBeenCalled();
});

it('输入框中有内容或有弹窗打开时不休眠', async () => {
  document.body.innerHTML = '<input type="text" value="abc" />';
  renderHook(() => useAutoHibernate());
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(discard).not.toHaveBeenCalled();
  document.body.innerHTML = '<div role="dialog"></div>';
  const dialog = document.querySelector('[role="dialog"]')!;
  const rects = vi
    .spyOn(dialog, 'getClientRects')
    .mockReturnValue([{}] as unknown as DOMRectList);
  await vi.advanceTimersByTimeAsync(60 * 1000);
  expect(discard).not.toHaveBeenCalled();
  // 弹窗关闭后只是隐藏，不影响休眠
  rects.mockReturnValue([] as unknown as DOMRectList);
  await vi.advanceTimersByTimeAsync(60 * 1000);
  expect(discard).toHaveBeenCalledTimes(1);
});

it('忽略 antd 用于测量高度的隐藏文本框', async () => {
  document.body.innerHTML = '<textarea aria-hidden="true">abc</textarea>';
  renderHook(() => useAutoHibernate());
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(discard).toHaveBeenCalledTimes(1);
});

it('关闭设置后不休眠', async () => {
  vi.mocked(settingsUtils.getSettings).mockResolvedValue({
    autoHibernateAdminTab: false,
  } as Awaited<ReturnType<typeof settingsUtils.getSettings>>);
  renderHook(() => useAutoHibernate());
  setHidden(true);
  await vi.advanceTimersByTimeAsync(HIBERNATE_DELAY);
  expect(discard).not.toHaveBeenCalled();
});

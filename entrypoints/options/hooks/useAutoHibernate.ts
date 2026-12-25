import { useEffect } from 'react';
import { ENUM_SETTINGS_PROPS } from '~/entrypoints/common/constants';
import { settingsUtils } from '~/entrypoints/common/storage';

const { AUTO_HIBERNATE_ADMIN_TAB } = ENUM_SETTINGS_PROPS;

export const HIBERNATE_DELAY = 10 * 60 * 1000;
const RETRY_DELAY = 60 * 1000;
// 只在内容可随时重新加载的页面休眠，设置、同步和导入导出页可能有未保存的内容
const HIBERNATE_PATHS = ['', '/', '/home', '/snapshots', '/recycle'];

// 是否有休眠后会丢失的操作：打开的弹窗、输入框中的内容
function hasPendingInput() {
  const dialogs = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')];
  if (dialogs.some(dialog => dialog.getClientRects().length)) return true;
  const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input:not([type]), input[type="text"], input[type="search"], textarea',
  );
  // antd 会在页面中保留一个隐藏的文本框用于测量高度，需要排除
  return [...inputs].some(
    input => !!input.value && !input.matches('[aria-hidden="true"]'),
  );
}

async function hibernate() {
  const path = window.location.hash.slice(1).split('?')[0];
  if (!HIBERNATE_PATHS.includes(path) || hasPendingInput()) return;
  const settings = await settingsUtils.getSettings();
  if (!settings[AUTO_HIBERNATE_ADMIN_TAB]) return;
  const tab = await browser.tabs.getCurrent();
  // 窗口被遮挡或最小化时页面也会隐藏，此时标签页仍是当前页，不能休眠
  if (!tab?.id || tab.active || !document.hidden) return;
  await browser.tabs.discard(tab.id);
}

// 管理后台在后台停留一段时间后自动休眠以释放内存，切回时由浏览器重新加载
export default function useAutoHibernate() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (delay: number) => {
      timer = setTimeout(async () => {
        await hibernate().catch(error => console.warn('Failed to hibernate', error));
        // 暂时不能休眠时稍后再试
        if (document.hidden && timer !== undefined) schedule(RETRY_DELAY);
      }, delay);
    };
    const onVisibilityChange = () => {
      clearTimeout(timer);
      timer = undefined;
      if (document.hidden) schedule(HIBERNATE_DELAY);
    };

    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTimeout(timer);
      timer = undefined;
    };
  }, []);
}

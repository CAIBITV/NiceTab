/**
 * 内容页 UI（发送目标弹窗、全局搜索弹窗、操作结果提示）按需注入。
 *
 * 内容脚本不再常驻所有网页，只在需要向当前标签页显示 UI 时，
 * 由扩展通过 scripting API 注入一次，之后复用已挂载的 UI。
 */

// 内容脚本隔离环境（isolated world）中的全局状态 key
export const CONTENT_UI_STATE_KEY = '__niceTabContentUi__';
// WXT 以 registration: 'runtime' 构建的内容脚本输出路径
const CONTENT_UI_FILE = '/content-scripts/content.js';
// 等待 UI 就绪的超时时间
const CONTENT_UI_TIMEOUT = 10000;

export type ContentUiState = {
  promise: Promise<boolean>;
  resolve: (ready: boolean) => void;
  started?: boolean;
};

type ClaimResult = 'inject' | 'ready' | 'failed';

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('content ui timeout')), ms);
    promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

// 在页面隔离环境中登记注入状态：已登记则等待其就绪，否则登记并返回 'inject'。
// 注意：该函数会被序列化后注入页面执行，不能引用外部变量。
function claimContentUi(key: string): ClaimResult | Promise<ClaimResult> {
  const scope = globalThis as typeof globalThis &
    Record<string, ContentUiState | undefined>;
  const existing = scope[key];
  if (existing) {
    return existing.promise.then(
      ready => (ready ? 'ready' : 'failed'),
      () => 'failed',
    );
  }
  let resolve: (ready: boolean) => void = () => {};
  const promise = new Promise<boolean>(r => {
    resolve = r;
  });
  scope[key] = { promise, resolve };
  return 'inject';
}

// 注入失败或超时后清除登记，便于下次重试
function releaseContentUi(key: string) {
  const scope = globalThis as typeof globalThis &
    Record<string, ContentUiState | undefined>;
  const state = scope[key];
  if (state && !state.started) {
    delete scope[key];
    state.resolve(false);
  }
}

/**
 * 确保指定标签页中已挂载内容页 UI。
 * 无法注入的页面（如浏览器内部页、扩展商店、扩展自身页面）返回 false。
 */
export async function ensureContentUi(tabId: number): Promise<boolean> {
  let claimed = false;
  try {
    const [claim] = await withTimeout(
      browser.scripting.executeScript({
        target: { tabId },
        func: claimContentUi,
        args: [CONTENT_UI_STATE_KEY],
      }),
      CONTENT_UI_TIMEOUT,
    );
    if (claim?.result === 'ready') return true;
    if (claim?.result !== 'inject') return false;

    claimed = true;
    const [injected] = await withTimeout(
      browser.scripting.executeScript({
        target: { tabId },
        files: [CONTENT_UI_FILE],
      }),
      CONTENT_UI_TIMEOUT,
    );
    return injected?.result === true;
  } catch (error) {
    console.warn('ensureContentUi failed', error);
    if (claimed) {
      await browser.scripting
        .executeScript({
          target: { tabId },
          func: releaseContentUi,
          args: [CONTENT_UI_STATE_KEY],
        })
        .catch(() => {});
    }
    return false;
  }
}

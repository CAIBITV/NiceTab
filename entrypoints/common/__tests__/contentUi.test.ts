import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT_UI_STATE_KEY, ensureContentUi, type ContentUiState } from '../contentUi';

const { executeScript } = vi.hoisted(() => ({ executeScript: vi.fn() }));
vi.mock('wxt/browser', () => ({ browser: { scripting: { executeScript } } }));

type Scope = typeof globalThis & Record<string, ContentUiState | undefined>;
const scope = globalThis as Scope;

type Injection = {
  func?: (...args: unknown[]) => unknown;
  args?: unknown[];
  files?: string[];
};

// 模拟页面隔离环境：func 在当前 globalThis 中执行，files 模拟内容脚本 main 挂载成功/失败
function mockPage({ mountOk = true, fileError = false } = {}) {
  executeScript.mockImplementation(async (injection: Injection) => {
    if (injection.func) {
      return [{ result: await injection.func(...(injection.args || [])) }];
    }
    if (fileError) throw new Error('inject failed');
    const state = scope[CONTENT_UI_STATE_KEY]!;
    state.started = true;
    state.resolve(mountOk);
    return [{ result: await state.promise }];
  });
}

const fileInjections = () =>
  executeScript.mock.calls.filter(([injection]) => (injection as Injection).files);

describe('ensureContentUi', () => {
  beforeEach(() => {
    executeScript.mockReset();
    delete scope[CONTENT_UI_STATE_KEY];
  });
  afterEach(() => {
    delete scope[CONTENT_UI_STATE_KEY];
  });

  it('injects the content ui file only once per page', async () => {
    mockPage();
    await expect(ensureContentUi(1)).resolves.toBe(true);
    await expect(ensureContentUi(1)).resolves.toBe(true);
    expect(fileInjections()).toHaveLength(1);
    expect(fileInjections()[0][0]).toMatchObject({
      target: { tabId: 1 },
      files: ['/content-scripts/content.js'],
    });
  });

  it('returns false on pages that cannot be scripted', async () => {
    executeScript.mockRejectedValue(new Error('Cannot access a chrome:// URL'));
    await expect(ensureContentUi(1)).resolves.toBe(false);
  });

  it('releases the claim after a failed injection so it can retry', async () => {
    mockPage({ fileError: true });
    await expect(ensureContentUi(1)).resolves.toBe(false);
    expect(scope[CONTENT_UI_STATE_KEY]).toBeUndefined();

    mockPage();
    await expect(ensureContentUi(1)).resolves.toBe(true);
  });

  it('returns false when the ui fails to mount', async () => {
    mockPage({ mountOk: false });
    await expect(ensureContentUi(1)).resolves.toBe(false);
  });
});

// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { afterEach, expect, it, vi } from 'vitest';
import { TabGroupIcon } from '~/entrypoints/common/components/TagIcons';
import commonMessages from '~/entrypoints/common/locale/modules/common/enUS';
import homeMessages from '~/entrypoints/common/locale/modules/home/enUS';
import IconPicker from '../components/IconPicker';
import { getFirstGrapheme } from '../utils';

afterEach(cleanup);

function mount(props: { icon?: string; disabled?: boolean } = {}) {
  const onChange = vi.fn();
  const onParentClick = vi.fn();
  render(
    <IntlProvider locale="en-US" messages={{ ...commonMessages, ...homeMessages }}>
      <div onClick={onParentClick}>
        <IconPicker {...props} onChange={onChange}>
          {props.icon || 'default'}
        </IconPicker>
      </div>
    </IntlProvider>,
  );
  fireEvent.click(screen.getAllByRole('button')[0]);
  return { onChange, onParentClick };
}

it('选择线条图标后按图标库键名保存', async () => {
  const { onChange, onParentClick } = mount();
  fireEvent.click(await screen.findByRole('button', { name: 'book' }));
  expect(onChange).toHaveBeenCalledWith('lu:book');
  expect(onParentClick).not.toHaveBeenCalled();
});

it('在面板内滚动时不带动页面，在面板外滚动时关闭面板', async () => {
  mount();
  const option = await screen.findByRole('button', { name: 'book' });
  // fireEvent 在默认行为被阻止时返回 false
  expect(fireEvent.wheel(option, { cancelable: true })).toBe(false);
  expect(screen.getAllByRole('button')[0].className).toContain('popover-open');
  expect(fireEvent.wheel(document.body, { cancelable: true })).toBe(true);
  expect(screen.getAllByRole('button')[0].className).not.toContain('popover-open');
});

it('图标库键名渲染为线条图标，未知键名使用默认图标', () => {
  const { container, rerender } = render(<TabGroupIcon icon="lu:book" />);
  expect(container.querySelector('svg')).not.toBeNull();
  expect(container.querySelector('.anticon')).toBeNull();
  rerender(<TabGroupIcon icon="lu:not-exist" />);
  expect(container.querySelector('.anticon')).not.toBeNull();
  expect(container.textContent).toBe('');
});

it('选择表情，不触发所在节点的点击', async () => {
  const { onChange, onParentClick } = mount({ icon: '🔥' });
  fireEvent.click(await screen.findByRole('button', { name: '📚' }));
  expect(onChange).toHaveBeenCalledWith('📚');
  expect(onParentClick).not.toHaveBeenCalled();
});

it('输入自定义图标时只取首个字符，空白不提交', async () => {
  const { onChange } = mount({ icon: '🔥' });
  const input = await screen.findByPlaceholderText('Any emoji or character');
  fireEvent.change(input, { target: { value: '  ' } });
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 });
  fireEvent.keyUp(input, { key: 'Enter', keyCode: 13 });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: '👨‍👩‍👧工作' } });
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 });
  expect(onChange).toHaveBeenCalledWith('👨‍👩‍👧');
});

it('恢复默认图标', async () => {
  const { onChange } = mount({ icon: '🔥' });
  fireEvent.click(await screen.findByRole('button', { name: 'Default' }));
  expect(onChange).toHaveBeenCalledWith(undefined);
});

it('锁定时不能打开选择面板', () => {
  mount({ disabled: true });
  expect(screen.queryByRole('button', { name: 'book' })).toBeNull();
});

it('首个字符按可见字符截取', () => {
  expect(getFirstGrapheme(' 工作')).toBe('工');
  expect(getFirstGrapheme('🏷️x')).toBe('🏷️');
  expect(getFirstGrapheme('   ')).toBe('');
});

import { useEffect, useState } from 'react';
import { Button, Input, Popover, Segmented } from 'antd';
import styled from 'styled-components';

import { ICON_LIBRARY, isLibraryIcon } from '~/entrypoints/common/components/iconLibrary';
import { useIntlUtls } from '~/entrypoints/common/hooks/global';
import type { StyledThemeProps } from '~/entrypoints/types';

import { getFirstGrapheme } from '../utils';

const POPOVER_CLASS = 'icon-picker-popover';
const EMOJI_OPTIONS = [
  ...['📁', '📌', '⭐', '🔥', '💡', '✅', '⏰', '📅', '🔖', '🏷️'],
  ...['💼', '📊', '📝', '📚', '🎓', '🔍', '📧', '💬', '👥', '🏠'],
  ...['💻', '⚙️', '🛠️', '🧪', '🐞', '🤖', '🌐', '☁️', '📦', '🗄️'],
  ...['🎨', '🎬', '🎵', '🎮', '📷', '🛒', '💰', '✈️', '🍔', '❤️'],
];

const StyledWrapper = styled.span`
  display: inline-flex;
  flex-shrink: 0;
`;

const StyledTrigger = styled.button<{ theme: StyledThemeProps }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 22px;
  height: 22px;
  padding: 0 3px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font-size: inherit;
  line-height: 1;
  cursor: pointer;
  &:hover:not(:disabled),
  &:focus-visible {
    background: ${props => props.theme.colorFillSecondary || 'rgba(0, 0, 0, 0.06)'};
  }
  &:disabled {
    cursor: inherit;
  }
`;

const StyledPanel = styled.div<{ theme: StyledThemeProps }>`
  width: 320px;
  .icon-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }
  .icon-options {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
  }
  .icon-option {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: inherit;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    &:hover,
    &:focus-visible,
    &[aria-pressed='true'] {
      background: ${props => props.theme.colorFillSecondary || 'rgba(0, 0, 0, 0.06)'};
    }
  }
  .icon-custom {
    margin-top: 8px;
  }
`;

interface IconPickerProps {
  icon?: string; // 当前的自定义图标
  children: React.ReactNode; // 当前展示的图标
  disabled?: boolean;
  onChange: (icon?: string) => void;
}

// 修改分类和标签组的图标
export default function IconPicker({
  icon,
  children,
  disabled,
  onChange,
}: IconPickerProps) {
  const { $fmt } = useIntlUtls();
  const [open, setOpen] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const stopPropagation = (e: React.SyntheticEvent) => e.stopPropagation();

  // 在面板内滚动时不带动页面；在面板外滚动时关闭，避免面板跟随页面重新定位而抖动
  useEffect(() => {
    if (!open) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // 页面缩放
      if (e.target instanceof Element && e.target.closest(`.${POPOVER_CLASS}`)) {
        e.preventDefault();
      } else {
        setOpen(false);
      }
    };
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => window.removeEventListener('wheel', onWheel, { capture: true });
  }, [open]);

  const handleOpenChange = (value: boolean) => {
    if (value && !disabled) setShowEmoji(!!icon && !isLibraryIcon(icon));
    setOpen(value && !disabled);
  };

  const handleChange = (value?: string) => {
    setOpen(false);
    if (value !== icon) onChange(value);
  };

  const renderOption = (value: string, name: string, content: React.ReactNode) => (
    <button
      key={value}
      type="button"
      className="icon-option"
      title={name}
      aria-label={name}
      aria-pressed={value === icon}
      onClick={() => handleChange(value)}
    >
      {content}
    </button>
  );

  return (
    // 面板通过 Portal 渲染，阻止事件冒泡到树节点触发选中或右键菜单
    <StyledWrapper
      onClick={stopPropagation}
      onContextMenu={open ? stopPropagation : undefined}
    >
      <Popover
        trigger="click"
        placement="bottomLeft"
        destroyTooltipOnHide
        overlayClassName={POPOVER_CLASS}
        open={open}
        onOpenChange={handleOpenChange}
        content={
          <StyledPanel>
            <div className="icon-header">
              <Segmented
                size="small"
                value={showEmoji ? 'emoji' : 'icon'}
                options={[
                  { label: $fmt('common.icon'), value: 'icon' },
                  { label: $fmt('home.icon.emoji'), value: 'emoji' },
                ]}
                onChange={value => setShowEmoji(value === 'emoji')}
              />
              <Button size="small" disabled={!icon} onClick={() => handleChange()}>
                {$fmt('common.default')}
              </Button>
            </div>
            <div className="icon-options">
              {showEmoji
                ? EMOJI_OPTIONS.map(option => renderOption(option, option, option))
                : Object.entries(ICON_LIBRARY).map(([key, Icon]) =>
                    renderOption(key, key.slice(3), <Icon />),
                  )}
            </div>
            {showEmoji && (
              <div className="icon-custom">
                <Input.Search
                  size="small"
                  placeholder={$fmt('home.icon.placeholder')}
                  enterButton={$fmt('common.confirm')}
                  onSearch={value => {
                    const newIcon = getFirstGrapheme(value);
                    if (newIcon) handleChange(newIcon);
                  }}
                />
              </div>
            )}
          </StyledPanel>
        }
      >
        <StyledTrigger
          type="button"
          disabled={disabled}
          title={disabled ? undefined : $fmt('home.icon.change')}
        >
          {children}
        </StyledTrigger>
      </Popover>
    </StyledWrapper>
  );
}

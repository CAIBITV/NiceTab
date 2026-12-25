import { useEffect, useState } from 'react';
import { Button, Popover } from 'antd';
import styled from 'styled-components';

import { ICON_LIBRARY } from '~/entrypoints/common/components/iconLibrary';
import { useIntlUtls } from '~/entrypoints/common/hooks/global';
import type { StyledThemeProps } from '~/entrypoints/types';

const POPOVER_CLASS = 'icon-picker-popover';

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

  const handleChange = (value?: string) => {
    setOpen(false);
    if (value !== icon) onChange(value);
  };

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
        onOpenChange={value => setOpen(value && !disabled)}
        content={
          <StyledPanel>
            <div className="icon-header">
              <span>{$fmt('home.icon.change')}</span>
              <Button size="small" disabled={!icon} onClick={() => handleChange()}>
                {$fmt('common.default')}
              </Button>
            </div>
            <div className="icon-options">
              {Object.entries(ICON_LIBRARY).map(([key, Icon]) => (
                <button
                  key={key}
                  type="button"
                  className="icon-option"
                  title={key.slice(3)}
                  aria-label={key.slice(3)}
                  aria-pressed={key === icon}
                  onClick={() => handleChange(key)}
                >
                  <Icon />
                </button>
              ))}
            </div>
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

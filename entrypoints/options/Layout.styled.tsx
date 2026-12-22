import styled, { css } from 'styled-components';
import type { StyledThemeProps } from '~/entrypoints/types';

export const defaultSidebarWidth = 280;
export const defaultRightPanelWidth = 400;

const handleHoverStyles = (position: 'left' | 'right', theme: StyledThemeProps) => css`
  width: 3px;
  ${position}: -1px;
  background-color: ${theme.colorPrimary || '#1677ff'};
`;

// 侧栏旁的竖排工具条：胶囊卡片 + 无边框图标按钮
const sideActionBoxStyles = css<{ theme: StyledThemeProps }>`
  padding: 4px;
  gap: 2px;
  border-radius: 12px;
  border: 1px solid ${props => props.theme.colorBorderSecondary || 'rgba(5, 5, 5, 0.06)'};
  background: ${props => props.theme.colorBgContainer || '#fff'};
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  .nicetab-btn {
    border-color: transparent;
    background: transparent;
    box-shadow: none;
    color: ${props => props.theme.colorTextSecondary};
    &:not(:disabled):hover {
      color: ${props => props.theme.colorPrimary};
      background: ${props => props.theme.colorFillTertiary};
    }
  }
`;

// 侧栏卡片样式
const sidePanelCardStyles = css<{ theme: StyledThemeProps }>`
  border-radius: 14px;
  border: 1px solid ${props => props.theme.colorBorderSecondary || 'rgba(5, 5, 5, 0.06)'};
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
`;

export const StyledHandle = styled.div<{
  theme: StyledThemeProps;
  $position: 'left' | 'right';
  $canDrag?: boolean;
  $dragging?: boolean;
}>`
  position: absolute;
  ${props => props.$position}: 0;
  top: 0;
  bottom: 0;
  width: 1px;
  background-color: transparent;
  z-index: 10;
  transition:
    width 0.2s,
    background-color 0.2s,
    ${props => props.$position} 0.2s;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: -2px;
    right: -2px;
  }

  ${props =>
    props.$canDrag &&
    css`
      cursor: col-resize;

      &:hover {
        ${handleHoverStyles(props.$position, props.theme)}
      }

      ${props.$dragging && handleHoverStyles(props.$position, props.theme)}
    `}
`;

export const StyledBaseSidebarWrapper = styled.div<{
  theme: StyledThemeProps;
}>`
  position: relative;

  .sidebar-inner-box {
    width: var(--sidebar-width, ${defaultSidebarWidth}px);
    height: calc(100vh - 180px);
    position: fixed;
    top: 100px;
    transition: transform 0.2s ease-in-out;
    transform: translateX(0);
    background: var(--bg-color);
    z-index: 10;
    ${sidePanelCardStyles}

    &.collapsed {
      .sidebar-inner-content {
        pointer-events: none;
        visibility: hidden;
        opacity: 0;
      }
      transform: translateX(calc(-1 * var(--sidebar-width, ${defaultSidebarWidth}px)));
    }

    /* 拖拽期间禁用 transition，避免布局滞后于鼠标 */
    body.dragging-resize & {
      transition: none;
    }

    .sidebar-action-box {
      position: absolute;
      box-sizing: border-box;
      top: 0;
      right: -50px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      visibility: visible;
      ${sideActionBoxStyles}
      .computing-icon {
        margin-top: 10px;
      }
    }
  }

  .sidebar-inner-content {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 16px 8px 12px 16px;
  }
`;

export const StyledBaseMainWrapper = styled.div`
  position: relative;
  width: 100%;
  min-height: 400px;
  display: grid;
  grid-template-columns:
    var(--sidebar-grid-col, ${defaultSidebarWidth}px)
    auto
    var(--right-panel-grid-col, ${defaultRightPanelWidth}px);
  transition: grid-template-columns 0.2s ease-in-out;
  // overflow-x: hidden;

  /* 拖拽期间禁用 transition，避免布局滞后于鼠标 */
  body.dragging-resize & {
    transition: none;
  }

  .main-content-wrapper {
    padding: 0 60px;
  }
`;

// 右侧面板基础样式
export const StyledBaseRightPanelWrapper = styled.div<{
  theme: StyledThemeProps;
}>`
  position: relative;

  .right-panel-inner-box {
    width: var(--panel-width, ${defaultRightPanelWidth}px);
    height: calc(100vh - 180px);
    position: fixed;
    top: 100px;
    right: 32px;
    transition: transform 0.2s ease-in-out;
    transform: translateX(0);
    background: var(--bg-color);
    z-index: 10;
    ${sidePanelCardStyles}

    &.collapsed {
      .right-panel-inner-content {
        pointer-events: none;
        visibility: hidden;
        opacity: 0;
      }
      transform: translateX(var(--panel-width, ${defaultRightPanelWidth}px));
    }

    /* 拖拽期间禁用 transition，避免布局滞后于鼠标 */
    body.dragging-resize & {
      transition: none;
    }

    .right-panel-action-box {
      position: absolute;
      box-sizing: border-box;
      top: 0;
      left: -50px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      visibility: visible;
      ${sideActionBoxStyles}
    }
  }

  .right-panel-inner-content {
    width: 100%;
    height: 100%;
    padding: 16px 12px 12px 16px;
  }
`;

export default {
  name: 'option-layout-styled',
};

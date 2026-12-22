import styled, { css } from 'styled-components';
import { ENUM_COLORS, PRIMARY_COLOR } from '~/entrypoints/common/constants';
import type { StyledThemeProps } from '~/entrypoints/types';
import { StyleBtnDisabled } from '~/entrypoints/common/style/Common.styled';

// 图标按钮：固定尺寸的圆角方块，悬停出现浅色底（取消放大效果）
const iconBoxBtnStyles = css<{ theme: StyledThemeProps }>`
  .action-btn {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    transition:
      background-color 0.15s,
      color 0.15s;
    &:not(.disabled):hover {
      transform: none;
      background: ${props => props.theme.colorFillTertiary};
    }
  }
`;

export const StyledGroupWrapper = styled.div<{
  $bgColor?: string;
  theme: StyledThemeProps;
}>`
  position: relative;
  width: 100%;
  padding: 12px 12px 10px;
  border-radius: 14px;
  border: 1px solid ${props => props.theme.colorBorderSecondary || 'rgba(5, 5, 5, 0.06)'};
  background: ${props => props.$bgColor || props.theme.colorBgContainer || '#fff'};
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
  &:hover {
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.05);
  }
  &:hover,
  &.selected {
    .group-header .group-header-top .group-actions-wrapper {
      opacity: 1;
    }
  }
  &.selected {
    border-color: ${props => props.theme.colorPrimaryBorder};
    box-shadow: 0 0 0 3px ${props => props.theme.colorPrimaryBg};
  }
`;
export const StyledGroupStickyHeader = styled.div<{ $bgColor?: string }>`
  position: sticky;
  top: 60px;
  z-index: 3;
  padding-bottom: 2px;
  border-radius: 12px 12px 0 0;
  background: ${props => props.$bgColor || '#fff'};
`;

export const StyledGroupHeader = styled.div<{ theme: StyledThemeProps }>`
  padding: 0 8px;
  .group-header-top {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 10px;
    min-height: 34px;
    .group-status-wrapper {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .group-name-wrapper {
      min-width: 0;
      .text-readonly {
        font-weight: 600;
        letter-spacing: 0.1px;
      }
      .edit-input-btn {
        opacity: 0;
      }
    }
    .group-info {
      display: flex;
      align-items: center;
      gap: 8px;
      /* 将操作区推到右侧；空间不足换行时操作区从左侧开始 */
      margin-right: auto;
      font-size: 12px;
      white-space: nowrap;
      .tab-count {
        padding: 0 8px;
        line-height: 20px;
        border-radius: 999px;
        font-weight: 500;
        color: ${props => props.theme.colorPrimary};
        background: ${props => props.theme.colorPrimaryBg};
      }
      .group-create-time {
        color: ${props => props.theme.colorTextTertiary || '#999'};
      }
    }
    .group-actions-wrapper {
      margin-left: -6px;
      opacity: 0.55;
      transition: opacity 0.2s;
    }
  }
  .group-action-btns {
    font-size: 14px;
    ${iconBoxBtnStyles}
  }
  &:hover .group-name-wrapper .edit-input-btn {
    opacity: 1;
  }
`;

export const StyledGroupHeaderRecycle = styled(StyledGroupHeader)`
  .group-header-top {
    min-height: 0;
  }
  display: flex;
  align-items: center;
  .group-header-top {
    .group-name-wrapper {
      margin-right: 0;
    }
  }
  .group-action-btns {
    margin-top: 0;
    padding: 0 8px;
    .action-btn {
      display: flex;
      align-items: center;
      color: ${props => props.theme.colorTextSecondary || '#333'};
      cursor: pointer;
      &:hover {
        color: ${props => props.theme.colorPrimary || PRIMARY_COLOR};
      }
      &.disabled {
        ${StyleBtnDisabled}
      }
    }
  }
`;

export const StyledTabActions = styled.div<{ theme: StyledThemeProps }>`
  display: flex;
  align-items: center;
  gap: 16px;
  height: 30px;
  margin-top: 4px;
  padding: 0 8px;
  font-size: 12px;
  user-select: none;
  .checkall-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
    .selected-count-text {
      font-variant-numeric: tabular-nums;
    }
  }
  .group-action-btns {
    ${iconBoxBtnStyles}
  }
  .tab-action-btns {
    margin: 4px 0;
    font-size: 12px;
    .action-btn {
      display: flex;
      align-items: center;
      color: ${props => props.theme.colorTextSecondary || '#333'};
      cursor: pointer;
      &:hover {
        color: ${props => props.theme.colorPrimary || PRIMARY_COLOR};
      }
    }
  }
`;

export const StyledTabListWrapper = styled.div`
  min-height: 24px;
  margin-top: 2px;
  // margin-left: 24px;
  .tab-list-checkbox-group {
    width: 100%;
    display: block;
  }
  .show-rest-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    margin-top: 12px;
    cursor: pointer;
    color: ${props => props.theme.colorTextSecondary || '#666'};
  }
`;

export default {
  name: 'option-tab-group-styled',
};

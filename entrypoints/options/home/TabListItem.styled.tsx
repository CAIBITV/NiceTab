import styled from 'styled-components';
import {
  StyledThemeProps,
  StyledEllipsis,
} from '~/entrypoints/common/style/Common.styled';

export const StyledTabItemWrapper = styled.div<{
  $bgColor?: string;
  theme: StyledThemeProps;
}>`
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border-radius: 8px;
  background: ${props => props.$bgColor || ''};
  transition: background-color 0.15s;
  &:hover {
    background: ${props => props.$bgColor || props.theme.colorFillQuaternary};
  }
  .checkbox-item {
    margin-right: 12px;
    opacity: 0.45;
    transition: opacity 0.15s;
    &.nicetab-checkbox-wrapper-checked {
      opacity: 1;
    }
  }
  .tab-item-btn {
    flex-shrink: 0;
    margin-left: 6px;
    &.btn-remove,
    &.btn-more {
      opacity: 0;
      transition: opacity 0.15s;
    }
    &.btn-remove {
      visibility: hidden;
      pointer-eventes: none;
    }
  }
  &:hover,
  &:has(.nicetab-dropdown-open) {
    .checkbox-item,
    .btn-more {
      opacity: 1;
    }
  }
  &:not(.locked):hover {
    .btn-remove {
      opacity: 1;
      visibility: visible;
      pointer-eventes: unset;
    }
  }
  .favicon-box {
    margin-right: 10px;
  }
`;

export const StyledTabTitle = styled.span<{ theme: StyledThemeProps }>`
  flex: 1;
  width: 0;
  ${StyledEllipsis}
  a.link {
    color: ${props => props.theme.colorText};
    &:hover {
      color: ${props => props.theme.colorPrimary};
      .tab-item-sub-text {
        color: ${props => props.theme.colorPrimary};
        opacity: 0.7;
      }
    }
  }
  .tab-item-title-text {
    font-size: 14px;
  }
  .tab-item-sub-text {
    margin-left: 8px;
    font-size: 12px;
    color: ${props => props.theme.colorTextTertiary};
  }
`;

export const StyledTabItemTooltip = styled.div<{ theme: StyledThemeProps }>`
  .tooltip-item {
    display: flex;
    gap: 8px;
    font-size: 14px;
    color: ${props => props.theme.colorTextSecondary || '#666'};

    .label {
      flex-shrink: 0;
      flex-grow: 0;
      color: ${props => props.theme.colorTextSecondary || '#333'};
      font-weight: bold;
    }
    .name,
    .link {
      flex: 1;
      width: 0;
      ${StyledEllipsis}
    }
  }
`;

export default {
  name: 'option-tab-item-styled',
};

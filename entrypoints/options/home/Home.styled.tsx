import styled, { css } from 'styled-components';
import { StyledEllipsis } from '~/entrypoints/common/style/Common.styled';
import type { StyledThemeProps } from '~/entrypoints/types';
import { StyledBaseMainWrapper } from '../Layout.styled';
import SidebarLayout from '../components/SidebarLayout';
import RightPanelLayout from '../components/RightPanelLayout';

export const StyledMainWrapper = StyledBaseMainWrapper;

// 无边框图标按钮组：悬停时出现浅色圆角底
const StyledIconGhostBtns = css<{ theme: StyledThemeProps }>`
  i {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    transition:
      background-color 0.2s,
      color 0.2s;
    &:hover {
      transform: none;
      background: ${props => props.theme.colorFillTertiary};
    }
  }
`;

export const StyledSidebarWrapper = styled(SidebarLayout)<{
  theme: StyledThemeProps;
}>`
  .sidebar-inner-content {
    padding-right: 4px;

    .tag-list-title {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      font-size: 15px;
      font-weight: 600;
      gap: 6px;
      .btn-help {
        color: ${props => props.theme.colorTextQuaternary};
      }
    }
    .count-info {
      flex-shrink: 0;
      padding: 10px 0 14px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 12px;
      li {
        padding: 0 8px;
        line-height: 22px;
        border-radius: 999px;
        color: ${props => props.theme.colorTextSecondary || '#666'};
        background: ${props => props.theme.colorFillQuaternary};
      }
    }
    .sidebar-action-btns-wrapper {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
      padding-right: 8px;
      gap: 12px;
      ${StyledIconGhostBtns}
    }
    .sidebar-tree-wrapper {
      flex: 1;
      height: 0;
      min-height: 0;
      overflow: hidden;
      .no-data {
        padding: 16px 0;
        button {
          font-size: 12px;
        }
      }
      .nicetab-tree {
        background: transparent;
        .nicetab-tree-treenode {
          border-radius: 8px;
        }
        /* 不展示展开箭头：点击已选中的分类切换展开/折叠，层级靠缩进区分 */
        .nicetab-tree-switcher {
          display: none;
        }
        .nicetab-tree-node-content-wrapper {
          border-radius: 6px;
        }
        .nicetab-tree-node-content-wrapper.nicetab-tree-node-selected {
          color: ${props => props.theme.colorPrimary};
          background: ${props => props.theme.colorPrimaryBg};
          .tree-node-title {
            font-weight: 600;
          }
        }
      }
    }
  }
`;

export const StyledTreeNodeItem = styled.div<{ theme: StyledThemeProps }>`
  display: flex;
  align-items: center;
  /* 始终占满一行（1lh 为目录树的行高）并垂直居中，悬停隐藏数量时名称不会上移 */
  min-height: 1lh;
  padding-right: 8px; // 防止滚动条出现时，内容被遮挡
  cursor: pointer;
  .tree-node-title {
    width: 0;
    flex: 1;
    ${StyledEllipsis}
  }

  .edit-input-btn {
    opacity: 0;
  }
  &:hover .edit-input-btn {
    opacity: 1;
  }

  .tree-node-count {
    flex-shrink: 0;
    margin-left: 8px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: ${props => props.theme.colorTextQuaternary};
  }
  .tree-node-icon-group {
    display: none;
    align-items: center;
    margin-left: 8px;
    flex-shrink: 0;
    gap: 4px;
  }
  /* 悬停或菜单打开时：隐藏数量，展示操作按钮 */
  &:hover,
  &:has(.nicetab-dropdown-open) {
    .tree-node-count {
      display: none;
    }
    .tree-node-icon-group {
      display: flex;
    }
  }
`;

export const StyledHelpInfoBox = styled.div`
  ul {
    padding-left: 16px;
    list-style-type: disc;
    li {
      margin-bottom: 8px;
    }
  }
`;

export const StyledRightPanelWrapper = styled(RightPanelLayout)<{
  theme: StyledThemeProps;
}>`
  .right-panel-inner-content {
    display: flex;
    flex-direction: column;
    .opened-tabs-title {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
      font-size: 15px;
      margin-bottom: 12px;
    }

    .opened-tabs-list {
      flex: 1;
      height: 0;
      overflow-y: auto;
      .no-data {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        height: 100%;
      }
    }
    .tab-list-checkbox-group {
      width: 100%;
      display: block;
    }
  }
`;

export const StyledGroupList = styled.div<{ theme: StyledThemeProps }>`
  .tip {
    padding: 0 16px;
    margin-bottom: 8px;
  }
  .count-info {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 4px;
    margin-bottom: 16px;
    font-size: 13px;
    color: ${props => props.theme.colorTextSecondary};
    .count-item strong {
      font-weight: 600;
      color: ${props => props.theme.colorText};
    }
  }
  /* 标签组卡片间距（放在外层容器上，便于虚拟列表正确测量高度） */
  .tab-group-item-box {
    padding-bottom: 16px;
  }
`;

export default {
  name: 'option-home-styled',
};

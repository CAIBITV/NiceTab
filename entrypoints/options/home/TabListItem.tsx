import React, { useCallback, useState, memo, useRef, useMemo } from 'react';
import {
  theme,
  Space,
  Checkbox,
  Popover,
  Dropdown,
  Modal,
  QRCode,
  Typography,
} from 'antd';
import type { MenuProps, CheckboxProps } from 'antd';
import {
  CloseOutlined,
  EditOutlined,
  QrcodeOutlined,
  MoreOutlined,
  CopyOutlined,
} from '@ant-design/icons';

import { tabTarget, type OpenMode } from '~/entrypoints/common/openUtils';
import {
  openModeItems,
  useOpenSavedTabs,
} from '~/entrypoints/common/components/OpenModeMenu';
import { TagItem, GroupItem, TabItem } from '~/entrypoints/types';
import type { ModifierKeys } from '~/entrypoints/common/utils/click';
import { classNames, escapeHtml, getOSInfo } from '~/entrypoints/common/utils';
import { settingsUtils } from '~/entrypoints/common/storage';
import { StyledActionIconBtn } from '~/entrypoints/common/style/Common.styled';
import { ENUM_COLORS, ENUM_SETTINGS_PROPS } from '~/entrypoints/common/constants';
import { eventEmitter, useIntlUtls } from '~/entrypoints/common/hooks/global';
import Favicon from '~/entrypoints/common/components/Favicon';

import {
  StyledTabItemWrapper,
  StyledTabTitle,
  StyledTabItemTooltip,
} from './TabListItem.styled';
import TabItemEditModal from './TabItemEditModal';

export type QuickSelectFunc = (tab: TabItem, selected?: boolean) => void;

// 标签页行高（用于分段加载时的占位高度计算）
export const TAB_ITEM_HEIGHT = 32;

// 拆分展示用的标题和副文本（不修改原数据）：
// 1. 标题以「 · http(s)://...」结尾时（如从 OneTab 导入的数据），把链接部分作为副文本弱化展示
// 2. 否则副文本展示域名
const TITLE_URL_SUFFIX_REG = /^(.*\S)\s+·\s+(https?:\/\/\S+)$/;
export function getTabDisplayText(title?: string, url?: string) {
  const text = title || '';
  const matched = text.match(TITLE_URL_SUFFIX_REG);
  if (matched) {
    return { main: matched[1], sub: matched[2] };
  }
  let host = '';
  try {
    host = url ? new URL(url).hostname : '';
  } catch {
    host = '';
  }
  return { main: text || url || '', sub: host };
}

type TabItemProps = TabItem & {
  tag: Pick<TagItem, 'isLocked' | 'isStarred'>;
  group: Pick<GroupItem, 'groupId' | 'isLocked' | 'isStarred'>;
  highlight?: boolean;
  onRemove?: (tabs: TabItem[], afterOpen?: boolean) => void;
  onChange?: (data: TabItem) => void;
  onCopy?: (tabs: TabItem[]) => void;
  onQuickSelect?: QuickSelectFunc;
};

const {
  DELETE_AFTER_RESTORE,
  CONFIRM_BEFORE_DELETING_TABS,
  SILENT_OPEN_TAB_MODIFIER_KEY,
  OPEN_TAB_MODIFIER_KEY,
  // SHOW_TAB_TITLE_TOOLTIP,
} = ENUM_SETTINGS_PROPS;
const osInfo = getOSInfo();

// 标签页tooltip内容
const TabItemTooltipMarkup = memo(function TabItemTooltipMarkup({
  tab,
}: {
  tab: TabItem;
}) {
  const { $fmt } = useIntlUtls();
  return (
    <StyledTabItemTooltip>
      <div className="tooltip-item tooltip-title">
        <span className="label">{$fmt('common.name')}:</span>
        <span className="name" title={tab.title}>
          {tab.title}
        </span>
      </div>
      <div className="tooltip-item tooltip-url">
        <span className="label">{$fmt('common.url')}:</span>
        <a className="link" href={tab.url} target="_blank" title={tab.url}>
          {tab.url}
        </a>
      </div>
    </StyledTabItemTooltip>
  );
});

export default memo(function TabListItem({
  tabId,
  title,
  url,
  favIconUrl,
  tag,
  group,
  highlight,
  onRemove,
  onChange,
  onCopy,
  onQuickSelect,
}: TabItemProps) {
  const { token } = theme.useToken();
  const { $fmt } = useIntlUtls();
  const [removeModal, removeContextHolder] = Modal.useModal();
  const [tooltipSwitch, setTooltipSwitch] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const tabRef = useRef<HTMLDivElement>(null);

  const tab = useMemo(
    () => ({ tabId, title, url, favIconUrl }),
    [tabId, title, url, favIconUrl],
  );

  // 确认编辑
  const handleModalConfirm = useCallback(
    (newData: TabItem) => {
      onChange?.(newData);
      setModalVisible(false);
    },
    [onChange],
  );

  const handleTabRemove = useCallback(async () => {
    const settings = settingsUtils.settings || {};
    if (!settings[CONFIRM_BEFORE_DELETING_TABS]) {
      onRemove?.([tab]);
      return;
    }

    const removeDesc = $fmt({
      id: 'home.removeDesc',
      values: {
        type: `${$fmt(
          'home.tab',
        )}${` <div style="display: inline-flex; align-items: center; font-weight: bold;">
          [<strong style="display: inline-block; max-width: 280px" class="ellipsis">
            ${escapeHtml(tab.title)}</strong>
          ]</div>
        `}`,
      },
    });
    const confirmed = await removeModal.confirm({
      title: $fmt('home.removeTitle'),
      content: <div dangerouslySetInnerHTML={{ __html: removeDesc }}></div>,
    });
    console.log('tab-remove-confirmed', confirmed);
    if (confirmed) {
      onRemove?.([tab]);
    }
  }, [$fmt, tab, onRemove]);

  const openSaved = useOpenSavedTabs();
  // 执行打开标签页
  const handleTabOpen = useCallback(
    async (active: boolean, mode?: OpenMode) => {
      const settings = settingsUtils.settings;
      // 如果直接单击未按下alt键，则打开新标签页并激活(active: true)，如果按下了alt键，则后台静默打开新标签页(active: false)
      const result = await openSaved([tabTarget(tab, { active })], mode);

      if (
        result.processedIds.length &&
        settings[DELETE_AFTER_RESTORE] &&
        !tag?.isLocked &&
        !group?.isLocked
      ) {
        onRemove?.([tab], true);
      }
      setTooltipVisible(false);
    },
    [tab, tag?.isLocked, group.isLocked, onRemove, openSaved],
  );

  // 鼠标点击标签页
  const onTabOpen = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      const settings = settingsUtils.settings;
      let silentModifierKey = settings[SILENT_OPEN_TAB_MODIFIER_KEY] || '';
      let defaultModifierKey = settings[OPEN_TAB_MODIFIER_KEY] || '';
      if (silentModifierKey === 'cmdOrCtrl') {
        silentModifierKey = osInfo.isMac ? 'meta' : 'ctrl';
      }
      if (defaultModifierKey === 'cmdOrCtrl') {
        defaultModifierKey = osInfo.isMac ? 'meta' : 'ctrl';
      }

      const defaultFlag = event?.[`${defaultModifierKey as ModifierKeys}Key`];
      const silentFlag = event?.[`${silentModifierKey as ModifierKeys}Key`];

      // 前台打开方式优先级高于静默打开方式
      if (defaultModifierKey && defaultFlag) {
        handleTabOpen(true);
      } else if (silentModifierKey && silentFlag) {
        handleTabOpen(false);
      } else if (!defaultModifierKey) {
        handleTabOpen(true);
      } else if (!silentModifierKey) {
        handleTabOpen(false);
      } else {
        // 兜底使用前台打开方式 (正常不会走到这一步)
        handleTabOpen(true);
      }
    },
    [handleTabOpen],
  );

  const moreItems: MenuProps['items'] = useMemo(
    () => [
      ...openModeItems($fmt, mode => handleTabOpen(true, mode)),
      {
        key: 'edit',
        label: $fmt('common.edit'),
        icon: <EditOutlined />,
        disabled: tag?.isLocked || group.isLocked,
      },
      {
        key: 'copy',
        label: $fmt('common.copy'),
        icon: <CopyOutlined />,
        disabled: tag?.isLocked || group.isLocked,
      },
      {
        key: 'qrcode',
        label: (
          <Popover
            color="#fbfbfb"
            destroyTooltipOnHide
            content={<QRCode value={tab.url!} color="#000" bordered={false} />}
          >
            <Space>
              <QrcodeOutlined />
              <Typography.Text>{$fmt('common.qrcode')}</Typography.Text>
            </Space>
          </Popover>
        ),
      },
    ],
    [$fmt, tag?.isLocked, group.isLocked, tab.url, handleTabOpen],
  );

  const onMoreItemClick = useCallback<Required<MenuProps>['onClick']>(
    ({ key }) => {
      if (key === 'copy') {
        onCopy?.([tab]);
      } else if (key === 'edit') {
        setModalVisible(true);
      }
    },
    [tab, onCopy],
  );

  const handleSelectChange = useCallback<Required<CheckboxProps>['onChange']>(
    e => {
      // console.log('handleSelectChange--e', e);
      const { shiftKey } = e.nativeEvent || {};
      if (e.target.checked) {
        shiftKey && onQuickSelect?.(tab, e.target.checked);
      } else {
        onQuickSelect?.(tab, e.target.checked);
      }
    },
    [onQuickSelect],
  );

  const displayText = useMemo(
    () => getTabDisplayText(tab.title, tab.url),
    [tab.title, tab.url],
  );

  const draggingListener = (value: boolean) => {
    setIsDragging(value);
    if (value) setTooltipVisible(false);
  };

  const scrollToTab = useCallback(() => {
    if (highlight && tabRef.current) {
      setTimeout(() => {
        tabRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [highlight]);
  useEffect(() => {
    scrollToTab();
  }, []);

  // 标签页 tooltip （已弃用-代码暂时保留）
  // useEffect(() => {
  //   const _toolTipswitch = !!settingsUtils?.settings?.[SHOW_TAB_TITLE_TOOLTIP];
  //   setTooltipSwitch(_toolTipswitch);
  //   if (_toolTipswitch) {
  //     eventEmitter.on('home:is-dragging', draggingListener);
  //   }
  //   return () => {
  //     eventEmitter.off('home:is-dragging', draggingListener);
  //   };
  // }, []);

  return (
    <>
      <StyledTabItemWrapper
        className={classNames(
          'tab-list-item select-none',
          (tag?.isLocked || group?.isLocked) && 'locked',
        )}
        ref={tabRef}
        data-id={tabId}
        $bgColor={highlight ? token.colorWarningHover : ''}
      >
        {/* checkbox */}
        <Checkbox
          className="checkbox-item"
          value={tab.tabId}
          onChange={handleSelectChange}
        ></Checkbox>
        {/* icon tab favicon */}
        <Favicon pageUrl={tab.url!} favIconUrl={tab.favIconUrl}></Favicon>
        {/* tab title */}
        <StyledTabTitle className="tab-item-title">
          <a
            className="link"
            href={tab.url}
            title={tab.title}
            draggable={false}
            onClick={onTabOpen}
          >
            <span className="tab-item-title-text">{displayText.main}</span>
            {displayText.sub && (
              <span className="tab-item-sub-text">{displayText.sub}</span>
            )}
          </a>
        </StyledTabTitle>
        <Dropdown
          menu={{ items: moreItems, onClick: onMoreItemClick }}
          trigger={['click']}
          destroyPopupOnHide
        >
          <StyledActionIconBtn
            className="tab-item-btn btn-more"
            $size="16"
            title={$fmt('common.more')}
          >
            <MoreOutlined />
          </StyledActionIconBtn>
        </Dropdown>

        {/* icon tab remove */}
        <StyledActionIconBtn
          className="tab-item-btn btn-remove"
          $size="16"
          title={$fmt('common.remove')}
          $hoverColor={ENUM_COLORS.red}
          onClick={handleTabRemove}
        >
          <CloseOutlined />
        </StyledActionIconBtn>
      </StyledTabItemWrapper>

      {/* 删除确认弹窗holder */}
      {removeContextHolder}

      {modalVisible && (
        <TabItemEditModal
          data={tab}
          visible={modalVisible}
          onOk={handleModalConfirm}
          onCancel={() => setModalVisible(false)}
        />
      )}
    </>
  );
});

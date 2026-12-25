import type { ComponentProps } from 'react';
import {
  LockOutlined,
  ProductOutlined,
  StarOutlined,
  TagOutlined,
} from '@ant-design/icons';

import { ICON_LIBRARY, isLibraryIcon } from './iconLibrary';

type IconProps = Pick<ComponentProps<typeof LockOutlined>, 'aria-hidden' | 'style'> & {
  icon?: string; // 自定义图标：图标库键名；早期数据可能是表情或单个字符
  isLocked?: boolean;
};

// 图标库中不存在的键名（如来自更新的版本）按默认图标展示
const hasCustomIcon = (icon?: string) =>
  !!icon && (!isLibraryIcon(icon) || !!ICON_LIBRARY[icon]);

// 自定义图标替换默认图标，锁定、星标状态以小图标附在后面
function CustomIcon({
  icon,
  isLocked,
  isStarred,
  style,
  ...props
}: IconProps & { isStarred?: boolean }) {
  const LibraryIcon = icon ? ICON_LIBRARY[icon] : undefined;
  const statusStyle = { fontSize: '0.8em', marginLeft: '2px' };
  return (
    <span
      {...props}
      style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1, ...style }}
    >
      {LibraryIcon ? <LibraryIcon /> : icon}
      {isLocked && <LockOutlined style={statusStyle} />}
      {!isLocked && isStarred && <StarOutlined style={statusStyle} />}
    </span>
  );
}

export function TagIcon({ icon, isLocked, ...props }: IconProps) {
  if (hasCustomIcon(icon))
    return <CustomIcon icon={icon} isLocked={isLocked} {...props} />;
  return isLocked ? <LockOutlined {...props} /> : <TagOutlined {...props} />;
}

export function TabGroupIcon({
  icon,
  isLocked,
  isStarred,
  ...props
}: IconProps & { isStarred?: boolean }) {
  if (hasCustomIcon(icon)) {
    return (
      <CustomIcon icon={icon} isLocked={isLocked} isStarred={isStarred} {...props} />
    );
  }
  if (isLocked) return <LockOutlined {...props} />;
  return isStarred ? <StarOutlined {...props} /> : <ProductOutlined {...props} />;
}

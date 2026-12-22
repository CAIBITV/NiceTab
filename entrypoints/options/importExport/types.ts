import { ExtContentParserFuncName } from '~/entrypoints/types';

export type BaseOptionItem = {
  type: number | string;
  label: string;
  disabled?: boolean;
};
export type FormatTypeOptionItem = BaseOptionItem & {
  funcName: ExtContentParserFuncName;
  extname: string;
  fileType: string;
  // 导入时文件选择框可接受的扩展名（默认为 .{extname}）
  accept?: string;
};

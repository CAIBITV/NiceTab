import { createContext } from 'react';

type GlobalContextProps = {
  rootWrapper: HTMLElement;
  // App 中的消息监听注册完成后调用，用于通知按需注入方 UI 已就绪
  onReady?: () => void;
};

export const ContentGlobalContext = createContext<GlobalContextProps>({
  rootWrapper: document.body,
});

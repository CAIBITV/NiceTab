import { theme } from 'antd';
import { ThemeProvider } from 'styled-components';
import { GlobalContext } from '~/entrypoints/common/hooks/global';
import SendTargetActionHolder from '~/entrypoints/options/home/SendTargetActionHolder';
import { GlobalSearchPanel } from '~/entrypoints/common/components/BaseGlobalSearch';
import { GlobalStyle } from '~/entrypoints/common/style/Common.styled';
import { ContentGlobalContext } from './context';

export default function App() {
  const { token } = theme.useToken();
  const NiceGlobalContext = useContext(GlobalContext);
  const { themeTypeConfig } = NiceGlobalContext;
  const { onReady } = useContext(ContentGlobalContext);

  // 子组件的 effect 先于父组件执行，此时 SendTargetActionHolder / GlobalSearchPanel 的消息监听已注册
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <ThemeProvider theme={{ ...themeTypeConfig, ...token }}>
      <GlobalStyle />
      <SendTargetActionHolder pageContext="contentScriptPage"></SendTargetActionHolder>
      <GlobalSearchPanel pageContext="contentScriptPage"></GlobalSearchPanel>
    </ThemeProvider>
  );
}

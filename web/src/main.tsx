import React, { useLayoutEffect, useSyncExternalStore } from 'react';
import { useRelationshipThemeStore } from './store/relationshipThemeStore';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import 'dayjs/locale/zh-cn';
import { RouterProvider } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { router } from './router';
import './i18n';
import './styles.css';
import './styles/theme.css';
import './styles/anniversary.css';
import './styles/dating-records.css';
import './styles/activity.css';
import './styles/dashboard.css';
import './styles/daily-interaction.css';
import './styles/search.css';
import './styles/timeline.css';
import './styles/calendar.css';
import './styles/cycle.css';
import './styles/focus.css';
import './styles/rewards.css';
import './styles/philosophy.css';
import './styles/animations.css';
import './styles/stickers.css';
import './styles/auth.css';
import './styles/navigation.css';
import './styles/responsive.css';
import './styles/profile.css';
import './styles/background.css';
import './styles/notifications.css';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribeMotion(listener: () => void) {
  reducedMotion.addEventListener('change', listener);
  return () => reducedMotion.removeEventListener('change', listener);
}

function AppProviders() {
  const reduceMotion = useSyncExternalStore(subscribeMotion, () => reducedMotion.matches);
  const { i18n } = useTranslation();
  const isEnglish = i18n.resolvedLanguage === 'en-US';
  const grayscale = useRelationshipThemeStore((state) => !state.hasCoupleRelationship);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = isEnglish ? 'en' : 'zh-CN';
    root.classList.toggle('theme-grayscale', grayscale);
    root.classList.toggle('theme-colorful', !grayscale);
  }, [grayscale, isEnglish]);
  dayjs.locale(isEnglish ? 'en' : 'zh-cn');

  return (
    <ConfigProvider
      locale={isEnglish ? enUS : zhCN}
      wave={{ disabled: true }}
      theme={{
        token: {
          motion: !reduceMotion,
          colorPrimary: grayscale ? '#42444b' : '#bb4149',
          colorInfo: grayscale ? '#505256' : '#65539a',
          colorSuccess: grayscale ? '#51565a' : '#307663',
          colorWarning: grayscale ? '#5b5652' : '#a55b1b',
          colorError: grayscale ? '#312e30' : '#b62b3e',
          colorText: grayscale ? '#26272b' : '#332943',
          colorTextSecondary: grayscale ? '#606167' : '#736578',
          colorTextPlaceholder: grayscale ? '#75777c' : '#85798a',
          colorBorder: grayscale ? '#c9cacf' : '#dfd2ce',
          colorBorderSecondary: grayscale ? '#e2e2e3' : '#ece1da',
          colorBgLayout: grayscale ? '#f1f1f2' : '#fcf7f0',
          colorBgContainer: grayscale ? '#fff' : '#fffefa',
          borderRadius: 9,
          borderRadiusLG: 16,
          borderRadiusSM: 6,
          controlHeight: 38,
          controlHeightLG: 46,
          fontFamily: '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        components: {
          Button: { fontWeight: 600, primaryShadow: 'none' },
          Card: { headerHeight: 54, headerFontSize: 17 },
          Table: { headerBg: grayscale ? '#f3f3f3' : '#fbf6f1' },
        },
      }}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AppProviders />
  </React.StrictMode>,
);

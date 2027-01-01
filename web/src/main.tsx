import React, { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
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
import './styles/finance.css';
import './styles/rewards.css';
import './styles/philosophy.css';
import './styles/animations.css';
import './styles/stickers.css';
import './styles/auth.css';
import './styles/navigation.css';
import './styles/profile.css';
import './styles/background.css';
import './styles/notifications.css';
import './styles/space-records.css';
import './styles/responsive.css';
import { silver, bloom } from './styles/design';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function subscribeMotion(listener: () => void) {
  reducedMotion.addEventListener('change', listener);
  return () => reducedMotion.removeEventListener('change', listener);
}

function AppProviders() {
  const reduceMotion = useSyncExternalStore(subscribeMotion, () => reducedMotion.matches);
  const { i18n } = useTranslation();
  const isEnglish = i18n.resolvedLanguage === 'en-US';
  const { hasCoupleRelationship, relationshipThemeLoaded, loadFailed } = useRelationshipThemeStore();
  const previous = useRef<boolean | undefined>(undefined);
  const palette = hasCoupleRelationship ? bloom : silver;

  useLayoutEffect(() => {
    document.documentElement.lang = isEnglish ? 'en' : 'zh-CN';
  }, [isEnglish]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!relationshipThemeLoaded) previous.current = undefined;
    // A failed refresh cannot establish a new baseline. Logout clears it.
    const confirmed = relationshipThemeLoaded && !loadFailed;
    const changed = confirmed && previous.current !== undefined && previous.current !== hasCoupleRelationship;
    if (confirmed) previous.current = hasCoupleRelationship;
    root.classList.toggle('theme-changing', changed && !reduceMotion);
    root.classList.toggle('theme-grayscale', !hasCoupleRelationship);
    root.classList.toggle('theme-colorful', hasCoupleRelationship);
    if (!changed || reduceMotion) return;
    const timer = window.setTimeout(() => root.classList.remove('theme-changing'), 1200);
    return () => window.clearTimeout(timer);
  }, [hasCoupleRelationship, relationshipThemeLoaded, loadFailed, reduceMotion]);

  dayjs.locale(isEnglish ? 'en' : 'zh-cn');

  return (
    <ConfigProvider
      locale={isEnglish ? enUS : zhCN}
      wave={{ disabled: true }}
      theme={{ ...palette, token: { ...palette.token, motion: !reduceMotion } }}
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

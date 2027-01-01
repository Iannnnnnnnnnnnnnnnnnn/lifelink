import { useTranslation } from 'react-i18next';
import { useThemeStore } from '../store/themeStore';

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const { preference, setPreference } = useThemeStore();
  return (
    <div className="theme-switcher" role="group" aria-label={t('theme.title')}>
      {(['minimal', 'colorful'] as const).map((theme) => (
        <button
          key={theme}
          type="button"
          aria-pressed={theme === preference}
          aria-label={t(`theme.${theme}`)}
          title={t(`theme.${theme}`)}
          onClick={() => setPreference(theme)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
            {theme === 'minimal' ? (
              <path fillRule="evenodd" d="M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2zm3 2v10h3v-2h2V5h-2V3z" />
            ) : (
              <path d="M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z" />
            )}
          </svg>
          <span>{t(`theme.${theme}`)}</span>
        </button>
      ))}
    </div>
  );
}

export function PixelHeart() {
  return <img className="pixel-heart" src="/favicon.svg" alt="" />;
}

// Each unit is one pixel of the LifeLink lettering.
const lettering = [
  'M0 0h2v8h5v2H0z',
  'M8 0h2v2H8zM8 3h2v7H8z',
  'M12 10V5h-1V3h1V1h1V0h4v2h-3v1h3v2h-3v5z',
  'M19 3h5v1h1v3h-5v1h5v2h-6V9h-1V4h1zM20 5v1h3V5z',
  'M27 0h2v8h5v2h-7z',
  'M35 0h2v2h-2zM35 3h2v7h-2z',
  'M38 3h6v1h1v6h-2V5h-3v5h-2z',
  'M46 0h2v5h1V4h1V3h3v1h-1v1h-1v1h-1v1h1v1h1v1h1v1h-3V9h-1V8h-1v2h-2z',
].join(' ');

export function Wordmark() {
  return (
    <svg role="img" aria-label="LifeLink" className="wordmark" viewBox="-1 -1 55 13" fill="currentColor" fillRule="evenodd">
      <path className="wordmark-depth" d={lettering} transform="translate(0 0.9)" />
      <path d={lettering} />
    </svg>
  );
}

export function Scene() {
  return (
    <div className="sunset" aria-hidden="true">
      <i /><i /><i /><i /><i />
    </div>
  );
}

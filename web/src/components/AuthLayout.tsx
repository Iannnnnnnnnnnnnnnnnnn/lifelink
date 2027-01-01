import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SiteFooter } from './SiteFooter';
import { PixelHeart, Scene, ThemeSwitcher, Wordmark } from './Scene';

export function AuthLayout({ children, register = false }: { children: ReactNode; register?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={`auth-page${register ? ' auth-register' : ''}`}>
      <Scene />
      <header className="auth-toolbar">
        <ThemeSwitcher />
        <LanguageSwitcher />
      </header>
      <main className="auth-content">
        <div className="auth-poster">
          <Wordmark />
          <p>{t('ui.lifeSlogan')}</p>
        </div>
        <section className="auth-card">
          <div className="auth-paper">
            <div className="auth-ornament"><PixelHeart /></div>
            <h1>{t(register ? 'auth.createAccount' : 'ui.welcomeBack')}</h1>
            {children}
          </div>
        </section>
      </main>
      <SiteFooter className="auth-footer" />
    </div>
  );
}

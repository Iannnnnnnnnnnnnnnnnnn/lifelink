import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SiteFooter } from './SiteFooter';
import { BrandMark, Scene, Wordmark } from './Scene';

export function AuthLayout({ children, register = false }: { children: ReactNode; register?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={register ? 'auth-page auth-register' : 'auth-page'}>
      <header className="auth-toolbar">
        <div className="brand-lockup"><BrandMark /><Wordmark /></div>
        <LanguageSwitcher />
      </header>
      <main className="auth-content">
        <div className="auth-poster">
          <Scene />
          <p>{t('ui.lifeSlogan')}</p>
          <span>{t('dashboard.silverSlogan')}</span>
        </div>
        <section className="auth-card" aria-labelledby="auth-heading">
          <h1 id="auth-heading">{t(register ? 'auth.createAccount' : 'ui.welcomeBack')}</h1>
          {children}
        </section>
      </main>
      <SiteFooter className="auth-footer" />
    </div>
  );
}

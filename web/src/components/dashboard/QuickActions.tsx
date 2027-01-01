import { CalendarOutlined, DownOutlined, HeartOutlined, PlusOutlined, ThunderboltOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RelationshipSummary } from '../../api/relationship';

const icons = {
  task: <>
    <path fill="#87c5aa" d="M4 3h12v1h1v14H3V4h1z" />
    <path fill="#fff9ed" d="M5 5h10v11H5z" stroke="none" />
    <path fill="#ffcf78" d="M7 2h6v3H7z" />
    <path fill="none" strokeWidth="1.7" d="m7 10 2 2 4-4" />
  </>,
  date: <>
    <path fill="#fff7e2" d="M3 4h14v1h1v12H2V5h1z" />
    <path fill="#ff8679" d="M2 4h16v4H2z" /><path d="M6 2v4m8-4v4" />
    <path fill="#ec626c" stroke="none" d="M7 10h2v1h2v-1h2v3h-1v1h-1v1H9v-1H8v-1H7z" />
  </>,
  clock: <>
    <path fill="#b5a1ee" d="M6 3h8v1h2v2h2v9h-2v2H4v-2H2V6h2V4h2z" />
    <path fill="#fff8eb" d="M7 5h6v1h2v2h1v5h-2v2H6v-2H4V8h1V6h2z" />
    <path fill="none" d="M10 7v4h3M8 1h4M5 17v2m10-2v2" />
  </>,
  wallet: <>
    <path fill="#97c998" d="M5 6V4h4V3h4V2h2v5H5z" />
    <path fill="#ffc374" d="M2 6h15v1h1v10H3v-1H2z" />
    <path fill="#ffdba6" d="M12 9h7v5h-7z" />
    <path d="M14 11h1v1h-1z" />
  </>,
  calendar: <>
    <path fill="#99c2fa" d="M2 4h16v13H2z" />
    <path fill="#fff8e7" d="M2 8h16v9H2z" />
    <path d="M6 2v4m8-4v4M5 11h2m2 0h2m2 0h2M5 14h2m2 0h2" />
  </>,
};

export function QuickActions({ space }: { space?: RelationshipSummary }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const base = `/relationships/${space?.id}`;
  const actions = [
    ...(space ? [
      { icon: icons.task, title: t('dashboard.newTask'), to: `${base}/todos?create=1` },
      { icon: icons.date, title: t('dashboard.newDate'), to: `/anniversaries/create?relationshipId=${space.id}` },
      { icon: icons.calendar, title: t('dashboard.openCalendar'), to: `${base}/calendar` },
    ] : []),
    { icon: icons.clock, title: t('dashboard.startFocus'), to: '/focus/timer' },
    { icon: icons.wallet, title: t('dashboard.createFinance'), to: '/finance/create' },
  ];
  return (
    <section className="quick-actions" aria-label={t('dashboard.quickActions')}>
      <div className="quick-grid">
        {actions.map((item) => (
          <Link key={item.to} to={item.to}>
            <svg aria-hidden="true" viewBox="0 0 20 20" stroke="var(--ll-ink)" strokeWidth="1.1">{item.icon}</svg>
            {item.title}
          </Link>
        ))}
        {space && (
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <DownOutlined />{t(expanded ? 'dashboard.collapseFeatures' : 'menu.more')}
          </button>
        )}
      </div>
      {expanded && space && (
        <div className="quick-extras">
          <Link to="/relationships/create"><PlusOutlined />{t('dashboard.createSpace')}</Link>
          <Link to="/relationships/join"><UsergroupAddOutlined />{t('dashboard.joinSpace')}</Link>
          <Link to="/anniversaries"><CalendarOutlined />{t('dashboard.allDates')}</Link>
          <Link to="/activities"><ThunderboltOutlined />{t('activity.allActivities')}</Link>
          {space.type === 'COUPLE' && <Link to={`${base}/cycle-care`}><HeartOutlined />{t('menu.cycleCare')}</Link>}
        </div>
      )}
    </section>
  );
}

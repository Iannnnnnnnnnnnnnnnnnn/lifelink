import { CalendarOutlined, CheckCircleOutlined, ClockCircleOutlined, EllipsisOutlined, UpOutlined, WalletOutlined, HeartOutlined, PlusOutlined, ThunderboltOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RelationshipSummary } from '../../api/relationship';

export function QuickActions({ space }: { space?: RelationshipSummary }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const base = `/relationships/${space?.id}`;
  const actions = [
    ...(space ? [
      { icon: <CheckCircleOutlined />, title: t('dashboard.newTask'), to: `${base}/todos?create=1` },
      { icon: <HeartOutlined />, title: t('dashboard.newDate'), to: `/anniversaries/create?relationshipId=${space.id}` },
      { icon: <CalendarOutlined />, title: t('dashboard.openCalendar'), to: `${base}/calendar` },
    ] : []),
    { icon: <ClockCircleOutlined />, title: t('dashboard.startFocus'), to: '/focus/timer' },
    { icon: <WalletOutlined />, title: t('dashboard.createFinance'), to: '/finance/create' },
  ];
  return (
    <section className="quick-actions" aria-label={t('dashboard.quickActions')}>
      <div className={space ? 'quick-grid' : 'quick-grid is-personal'}>
        {actions.map((item) => (
          <Link key={item.to} to={item.to}>
            <span className="action-icon">{item.icon}</span>
            {item.title}
          </Link>
        ))}
        {space && (
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <span className="action-icon">{expanded ? <UpOutlined /> : <EllipsisOutlined />}</span>{t(expanded ? 'dashboard.collapseFeatures' : 'menu.more')}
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

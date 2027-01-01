import { CalendarOutlined, EditOutlined, PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { RelationshipSummary } from '../../api/relationship';
import { useAuthStore } from '../../store/authStore';
import { formatDashboardDate } from '../../utils/date';
import { useRelationshipThemeStore } from '../../store/relationshipThemeStore';
import { Scene } from '../Scene';

export function DashboardHero({ space }: { space?: RelationshipSummary }) {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);

  const bloom = useRelationshipThemeStore((state) => state.hasCoupleRelationship);

  return (
    <section className="dashboard-hero">
      <Scene />
      <div className="dashboard-intro">
        <span><CalendarOutlined /> {formatDashboardDate(new Date(), i18n.resolvedLanguage)}</span>
        <h1>{space ? t('home.welcome', { name: user?.username || t('home.defaultUser') }) : t('dashboard.firstTitle')}</h1>
        <p>{space ? t(bloom ? 'dashboard.bloomSlogan' : 'dashboard.silverSlogan') : t('dashboard.firstHint')}</p>
        <div className="hero-actions">
          <Link to={space ? `/daily/create?relationshipId=${space.id}` : '/relationships/create'}>
            {space ? <EditOutlined /> : <PlusOutlined />}
            {space ? t('dashboard.newPost') : t('dashboard.createSpace')}
          </Link>
          <Link to={space ? `/relationships/${space.id}` : '/relationships/join'}>
            <TeamOutlined />
            {space ? t('dashboard.enterMySpace') : t('dashboard.joinSpace')}
          </Link>
        </div>
      </div>
    </section>
  );
}

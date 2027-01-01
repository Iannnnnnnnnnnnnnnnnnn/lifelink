import { ArrowRightOutlined, PlusOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import { Button, Card, Skeleton, Space, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Scene } from '../components/Scene';
import { EmptyState } from '../components/decorations/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { useRelationshipThemeStore } from '../store/relationshipThemeStore';
import { formatDate } from '../utils/date';
import { getRelationshipTypeLabel, getRoleLabel } from '../utils/display';

export function RelationshipList() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { relationships, relationshipThemeLoaded, loadFailed, fetchRelationshipThemeStatus } = useRelationshipThemeStore();

  return (
    <Space direction="vertical" size={20} className="page-wide">
      <div className="page-heading">
        <Typography.Title level={2}>{t('menu.relationships')}</Typography.Title>
        <Space wrap>
          <Button icon={<UsergroupAddOutlined />} onClick={() => navigate('/relationships/join')}>
            {t('relationship.join')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/relationships/create')}>
            {t('relationship.create')}
          </Button>
        </Space>
      </div>
      {loadFailed ? (
        <ErrorState onRetry={fetchRelationshipThemeStatus} />
      ) : !relationshipThemeLoaded ? (
        <Skeleton active />
      ) : !relationships.length ? (
        <Card><EmptyState description={t('dashboard.firstHint')} /></Card>
      ) : (
        <div className="relationship-grid">
          {relationships.map((space) => (
            <Link key={space.id} to={`/relationships/${space.id}`} className="relationship-card">
              <div className="space-cover">
                <Scene />
                <div>{getRelationshipTypeLabel(t, space.type)} · {getRoleLabel(t, space.currentUserRole)}</div>
                <h3>{space.name}</h3>
              </div>
              {space.description && <Typography.Paragraph ellipsis={{ rows: 2 }}>{space.description}</Typography.Paragraph>}
              <div className="space-caption">
                {t('relationship.createdAt')} {formatDate(space.createdAt, t, i18n.resolvedLanguage)}
                <ArrowRightOutlined />
              </div>
            </Link>
          ))}
        </div>
      )}
    </Space>
  );
}

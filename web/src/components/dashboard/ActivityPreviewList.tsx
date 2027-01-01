import { Link } from 'react-router-dom';
import { Avatar, List, Skeleton, Space, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { SpaceActivity } from '../../api/activity';
import { getActivityIcon, getActivityTag, getActivityText } from '../../utils/activity';
import { formatDateTime } from '../../utils/date';
import { EmptyState } from '../decorations/EmptyState';

interface ActivityPreviewListProps {
  items: SpaceActivity[];
  loading: boolean;
}

export function ActivityPreviewList({ items, loading }: ActivityPreviewListProps) {
  const { t, i18n } = useTranslation();

  if (loading) {
    return <Skeleton active paragraph={{ rows: 4 }} />;
  }

  if (items.length === 0) {
    return <EmptyState description={t('dashboard.noActivities')} />;
  }

  return (
    <List
      className="dashboard-list dashboard-activity"
      dataSource={items.slice(0, 5)}
      renderItem={(item) => (
        <List.Item className="dashboard-list-item clickable-list-item">
          <Link className="preview-link" to={`/relationships/${item.relationshipId}/activities`}>
            <List.Item.Meta
              avatar={<Avatar src={item.actorAvatarUrl} icon={getActivityIcon(item.activityType)} />}
              title={<Typography.Text>{getActivityText(item, t)}</Typography.Text>}
              description={
                <Space wrap>
                  <span>{getActivityTag(item.activityType, t)}</span>
                  <Typography.Text type="secondary">{formatDateTime(item.createdAt, t, i18n.resolvedLanguage)}</Typography.Text>
                </Space>
              }
            />
          </Link>
        </List.Item>
      )}
    />
  );
}

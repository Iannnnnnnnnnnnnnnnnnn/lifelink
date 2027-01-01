import { Link } from 'react-router-dom';
import { List, Skeleton, Space, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { DailyPost } from '../../api/daily';
import { formatDateTime } from '../../utils/date';
import { EmptyState } from '../decorations/EmptyState';

interface RecentDailyListProps {
  items: DailyPost[];
  loading: boolean;
  onCreate: () => void;
}

export function RecentDailyList({ items, loading, onCreate }: RecentDailyListProps) {
  const { t, i18n } = useTranslation();

  if (loading) {
    return <Skeleton active paragraph={{ rows: 4 }} />;
  }

  if (items.length === 0) {
    return <EmptyState description={<span>{t('dashboard.noDaily')} · <button className="empty-link" type="button" onClick={onCreate}>{t('dashboard.createDaily')}</button></span>} />;
  }

  return (
    <List
      className="dashboard-list dashboard-journal"
      dataSource={items.slice(0, 3)}
      renderItem={(post) => (
        <List.Item className="dashboard-list-item clickable-list-item">
          <Link className="preview-link" to={`/daily/${post.id}`}>
            <List.Item.Meta
              title={
                <Space wrap>
                  <Typography.Text strong>{post.username}</Typography.Text>
                  {post.mood && <Tag color="default">{post.mood}</Tag>}
                </Space>
              }
              description={
                <Space direction="vertical" size={8} className="full-width">
                  <Typography.Paragraph ellipsis={{ rows: 2 }} className="list-description">
                    {post.content}
                  </Typography.Paragraph>
                  {post.images?.length > 0 && (
                    <div className="dashboard-photos">
                      {post.images.slice(0, 3).map((image) => (
                        <img loading="lazy" key={image.sortOrder} src={image.url} alt={image.originalName} />
                      ))}
                    </div>
                  )}
                  <Typography.Text type="secondary">{formatDateTime(post.createdAt, t, i18n.resolvedLanguage)}</Typography.Text>
                </Space>
              }
            />
          </Link>
        </List.Item>
      )}
    />
  );
}

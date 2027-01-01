import { ReloadOutlined } from '@ant-design/icons';
import { Avatar, Button, Card, Select, Space, Spin, Tag, Timeline, Typography } from 'antd';
import { RecordFooter, useRecordPages } from '../hooks/useRecordPages';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getMyActivities, getRelationshipActivities, SpaceActivity } from '../api/activity';
import { getActivityIcon, getActivityTag, getActivityText, shouldShowActivityContent } from '../utils/activity';
import { EmptyState } from '../components/decorations/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { formatDateTime } from '../utils/date';
function target(item: SpaceActivity) {
  if (!item.targetId) return;
  if (item.targetType === 'DAILY_POST_COMMENT' && item.metadata?.postId) return `/daily/${item.metadata.postId}?commentId=${item.targetId}`;
  if (item.targetType === 'DAILY_POST') return `/daily/${item.targetId}`;
  if (item.targetType === 'ANNIVERSARY') return `/anniversaries/${item.targetId}`;
  if (item.targetType === 'SPACE_TODO') return `/relationships/${item.relationshipId}/todos?todoId=${item.targetId}`;
}

const activityOptions = [
  'RELATIONSHIP_CREATED',
  'MEMBER_JOINED',
  'DAILY_POST_CREATED',
  'TODO_CREATED',
  'TODO_COMPLETED',
  'TODO_REOPENED',
  'ANNIVERSARY_CREATED',
];

export function ActivityTimeline() {
  const { t, i18n } = useTranslation();
  const params = useParams();
  const relationshipId = params.relationshipId ? Number(params.relationshipId) : undefined;
  const [search, setSearch] = useSearchParams();
  const activityType = search.get('activityType') || undefined;
  const pages = useRecordPages<SpaceActivity>(`activities:${relationshipId}:${activityType}`, 50, async (page) => {
    const query = { activityType, page, size: 50 };
    return (await (relationshipId ? getRelationshipActivities(relationshipId, query) : getMyActivities(query))).data.data;
  });
  const { items, loading, error: pageError, refresh: loadData } = pages;

  return (
    <Space direction="vertical" size={16} className="page-wide">
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{relationshipId ? t('activity.title') : t('activity.allActivities')}</Typography.Title>
          <Typography.Text type="secondary">{t('activity.subtitle')}</Typography.Text>
        </div>
        <Space wrap className="activity-toolbar">
          <Select
            allowClear
            className="relationship-filter"
            aria-label={t('activity.filterType')} placeholder={t('activity.filterType')}
            value={activityType}
            onChange={(value) => setSearch(value ? { activityType: value } : {}, { replace: true })}
            options={activityOptions.map((value) => ({ value, label: getActivityTag(value, t) }))}
          />
          <Button icon={<ReloadOutlined />} loading={loading} onClick={loadData}>
            {t('common.refresh')}
          </Button>
        </Space>
      </div>

      <Card className="activity-timeline-card">
        {pageError && !items.length ? (
          <ErrorState type={pageError} onRetry={loadData} />
        ) : (
        <Spin spinning={loading}>
          {items.length === 0 ? (
            <EmptyState description={t('activity.empty')} />
          ) : (
            <Timeline
              items={items.map((item) => ({
                dot: getActivityIcon(item.activityType),
                children: (
                  <Card size="small" className="activity-item-card">
                    <div className="activity-item-head">
                      <div className="activity-actor">
                        <Avatar src={item.actorAvatarUrl}>{item.actorUsername?.[0]}</Avatar>
                        <div>
                          <Typography.Text strong>{item.actorUsername || t('activity.someone')}</Typography.Text>
                          <div className="activity-meta">{formatDateTime(item.createdAt, t, i18n.resolvedLanguage)}</div>
                        </div>
                      </div>
                      <Space wrap>
                        {item.relationshipName && <Tag>{item.relationshipName}</Tag>}
                        <Tag color="blue">{getActivityTag(item.activityType, t)}</Tag>
                      </Space>
                    </div>
                    {item.metadata?.unavailable ? <Typography.Text type="secondary">{t('review.gone')}</Typography.Text> : <>
                      <Typography.Paragraph className="activity-text">{getActivityText(item, t)}</Typography.Paragraph>
                      {target(item) && <Link to={target(item)!}>{t(item.targetType === 'SPACE_TODO' ? 'review.seeTodo' : 'review.original')}</Link>}
                    </>}
                    {item.content && shouldShowActivityContent(item.activityType) && <Typography.Text type="secondary">{item.content}</Typography.Text>}
                  </Card>
                ),
              }))}
            />
          )}
          {items.length > 0 && <RecordFooter {...pages} />}
        </Spin>
        )}
      </Card>
    </Space>
  );
}

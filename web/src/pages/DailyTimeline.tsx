import { DeleteOutlined, HeartFilled, HeartOutlined, MessageOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { Avatar, Button, Card, Image, message, Popconfirm, Segmented, Skeleton, Space, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { deleteDailyPost, DailyPost, getDailyPosts, likeDailyPost, unlikeDailyPost } from '../api/daily';
import type { RelationshipSummary } from '../api/relationship';
import { useAuthStore } from '../store/authStore';
import { EmptyState } from '../components/decorations/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { formatDateTime } from '../utils/date';
import { getPageErrorType, PageErrorType } from '../utils/error';

function getRelationshipIdFromSearch(searchParams: URLSearchParams) {
  const value = searchParams.get('relationshipId') || searchParams.get('spaceId');
  if (!value) {
    return undefined;
  }
  const id = Number(value);
  return Number.isFinite(id) ? id : undefined;
}

export function DailyTimeline() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const relationshipId = getRelationshipIdFromSearch(searchParams);
  const currentUser = useAuthStore((state) => state.user);
  const [posts, setPosts] = useState<DailyPost[]>([]);
  const currentSpace = useOutletContext<RelationshipSummary | undefined>();
  const [loading, setLoading] = useState(false);
  const [likingIds, setLikingIds] = useState<number[]>([]);
  const [pageError, setPageError] = useState<PageErrorType | null>(null);
  const [messageApi, contextHolder] = message.useMessage();

  const loadPosts = async () => {
    setLoading(true);
    try {
      const response = await getDailyPosts({ relationshipId, page: 1, size: 20 });
      setPosts(response.data.data);
      setPageError(null);
    } catch (error) {
      setPageError(getPageErrorType(error));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (postId: number) => {
    try {
      await deleteDailyPost(postId);
      messageApi.success(t('daily.deleteSuccess'));
      loadPosts();
    } catch (error) {
      messageApi.error(t('daily.deleteFailed'));
    }
  };

  const handleToggleLike = async (post: DailyPost) => {
    setLikingIds((ids) => ids.concat(post.id));
    try {
      const response = post.likedByMe ? await unlikeDailyPost(post.id) : await likeDailyPost(post.id);
      setPosts((items) => items.map((item) => (item.id === post.id ? { ...item, ...response.data.data } : item)));
      messageApi.success(post.likedByMe ? t('dailyInteraction.unlikeSuccess') : t('dailyInteraction.likeSuccess'));
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setLikingIds((ids) => ids.filter((id) => id !== post.id));
    }
  };

  const handleRelationshipChange = (value?: number) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set('relationshipId', String(value));
    } else {
      nextParams.delete('relationshipId');
    }
    nextParams.delete('spaceId');
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    loadPosts();
  }, [relationshipId]);

  return (
    <Space direction="vertical" size={16} className="page-wide daily-feed">
      {contextHolder}
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{t('daily.title')}</Typography.Title>
          <Typography.Text type="secondary">{t('daily.subtitle')}</Typography.Text>
        </div>
        <Space wrap>
          {currentSpace && <Segmented
            value={relationshipId ? 'space' : 'all'}
            options={[{ label: t('menu.currentSpace'), value: 'space' }, { label: t('common.all'), value: 'all' }]}
            onChange={(value) => handleRelationshipChange(value === 'space' ? currentSpace.id : undefined)}
          />}
          <Button icon={<ReloadOutlined />} loading={loading} onClick={() => loadPosts()}>
            {t('common.refresh')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate(currentSpace ? '/daily/create?relationshipId=' + currentSpace.id : '/daily/create')}>
            {t('daily.create')}
          </Button>
        </Space>
      </div>

      {pageError ? (
        <ErrorState type={pageError} onRetry={() => loadPosts()} />
      ) : loading && posts.length === 0 ? (
        <Card>
          <Skeleton active paragraph={{ rows: 5 }} />
        </Card>
      ) : posts.length === 0 ? (
        <Card>
          <EmptyState description={t('daily.empty')} />
        </Card>
      ) : (
        <Space direction="vertical" size={12} className="page-wide">
          {posts.map((post) => (
            <Card
              key={post.id}
              hoverable
              className="daily-card"
              title={
                <Space wrap>
                  <Avatar size={32}>{post.username?.slice(0, 1)}</Avatar>
                  <Typography.Text strong>{post.username}</Typography.Text>
                  {!relationshipId && <Tag>{post.relationshipName}</Tag>}
                  {post.mood && <Tag color="processing">{post.mood}</Tag>}
                </Space>
              }
              extra={
                currentUser?.id === post.userId ? (
                  <Popconfirm
                    title={t('daily.deleteConfirm')}
                    okText={t('common.confirm')}
                    cancelText={t('common.cancel')}
                    onConfirm={(event) => {
                      event?.stopPropagation();
                      handleDelete(post.id);
                    }}
                  >
                    <Button danger size="small" icon={<DeleteOutlined />} onClick={(event) => event.stopPropagation()}>
                      {t('common.delete')}
                    </Button>
                  </Popconfirm>
                ) : null
              }
              onClick={() => navigate(`/daily/${post.id}`)}
            >
              <Space direction="vertical" size={12} className="full-width">
                <Typography.Paragraph className="daily-content">
                  <Link to={`/daily/${post.id}`} onClick={(event) => event.stopPropagation()}>{post.content}</Link>
                </Typography.Paragraph>
                {post.images && post.images.length > 0 && (
                  <div onClick={(event) => event.stopPropagation()}>
                    <Image.PreviewGroup>
                      <Space wrap>
                        {post.images.map((image) => (
                          <Image
                            key={image.fileId}
                            src={image.url}
                            alt={image.originalName}
                            width={96}
                            height={96}
                            style={{ objectFit: 'cover', borderRadius: 6 }}
                          />
                        ))}
                      </Space>
                    </Image.PreviewGroup>
                  </div>
                )}
                <div className="daily-interaction-bar" onClick={(event) => event.stopPropagation()}>
                  <Space className="daily-interaction-actions">
                    <Button
                      size="small"
                      className={`daily-like-button ${post.likedByMe ? 'liked' : ''}`}
                      icon={post.likedByMe ? <HeartFilled /> : <HeartOutlined />}
                      loading={likingIds.includes(post.id)}
                      onClick={() => handleToggleLike(post)}
                    >
                      {post.likeCount || 0}
                    </Button>
                    <Button size="small" icon={<MessageOutlined />} onClick={() => navigate(`/daily/${post.id}`)}>
                      {post.commentCount || 0}
                    </Button>
                  </Space>
                  <Typography.Text type="secondary">{formatDateTime(post.createdAt, t, i18n.resolvedLanguage)}</Typography.Text>
                </div>
              </Space>
            </Card>
          ))}
        </Space>
      )}
    </Space>
  );
}

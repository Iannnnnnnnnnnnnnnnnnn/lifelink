import { SpacePicker } from '../../components/SpacePicker';
import { useAppStore } from '../../store/appStore';
import { Button, Image, Text, View } from '@tarojs/components';
import { useDidShow } from '@tarojs/taro';
import { useRef, useState } from 'react';
import { getDailyPosts, likeDailyPost, unlikeDailyPost, type DailyPost } from '../../api/daily';
import { EmptyState } from '../../components/EmptyState';
import { PageShell } from '../../components/PageShell';
import { requireLogin } from '../../utils/auth';
import { displayLabel, formatDateTime, truncate } from '../../utils/format';
import { goDailyCreate } from '../../utils/navigation';
import './index.scss';

export default function DailyPage() {
  const relationshipId = useAppStore((state) => state.selectedRelationshipId);
  const [posts, setPosts] = useState<DailyPost[]>([]);
  const requestId = useRef(0);
  const [loading, setLoading] = useState(false);
  const [likingId, setLikingId] = useState<number>();

  async function loadPosts() {
    if (!requireLogin()) return;
    const current = ++requestId.current;
    setLoading(true);
    setPosts([]);
    try {
      const relationshipId = useAppStore.getState().selectedRelationshipId;
      const data = await getDailyPosts({ relationshipId, page: 1, size: 20 });
      if (current === requestId.current) setPosts(data);
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }

  async function toggleLike(item: DailyPost) {
    setLikingId(item.id);
    try {
      const result = item.likedByMe ? await unlikeDailyPost(item.id) : await likeDailyPost(item.id);
      setPosts((list) =>
        list.map((post) =>
          post.id === item.id
            ? { ...post, likeCount: result.likeCount, commentCount: result.commentCount, likedByMe: result.likedByMe }
            : post
        )
      );
    } finally {
      setLikingId(undefined);
    }
  }

  useDidShow(() => {
    if (!requireLogin()) return;
    useAppStore.getState().refreshRelationshipsAndTheme().then(loadPosts, loadPosts);
  });

  return (
    <PageShell>
      <View className="page daily-page">
        <SpacePicker onChange={loadPosts} />
        <View className="daily-toolbar">
          <Text className="daily-title">日常时间线</Text>
          <Button className="primary-button daily-create" onClick={() => goDailyCreate(relationshipId ? Number(relationshipId) : undefined)}>
            发布
          </Button>
        </View>

        {posts.length ? (
          posts.map((item) => (
            <View className="daily-card card" key={item.id}>
              <View className="daily-card__header">
                <Text className="daily-card__author">{item.username || '成员'}</Text>
                <Text className="muted">{formatDateTime(item.createdAt)}</Text>
              </View>
              <Text className="daily-card__space">{item.relationshipName || ''} {item.mood ? `· ${displayLabel(item.mood)}` : ''}</Text>
              <Text className="daily-card__content">{truncate(item.content, 160)}</Text>
              {item.images?.length ? (
                <View className="daily-images">
                  {item.images.slice(0, 3).map((image) => (
                    <Image className="daily-image" key={image.fileId} src={image.url} mode="aspectFill" />
                  ))}
                </View>
              ) : null}
              <View className="daily-actions">
                <Button className="ghost-button daily-action" loading={likingId === item.id} onClick={() => toggleLike(item)}>
                  {item.likedByMe ? '已点赞' : '点赞'} {item.likeCount || 0}
                </Button>
                <Text className="muted">评论 {item.commentCount || 0}</Text>
              </View>
            </View>
          ))
        ) : (
          <EmptyState title={loading ? '加载中...' : '暂无日常'} actionText="发布日常" onAction={() => goDailyCreate(relationshipId)} />
        )}
      </View>
    </PageShell>
  );
}

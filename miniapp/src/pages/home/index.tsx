import sunset from '../../assets/sunset.webp';
import { SpacePicker } from '../../components/SpacePicker';
import { Button, Image, Text, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { useRef, useState } from 'react';
import { getAnniversaries, type Anniversary } from '../../api/anniversary';
import { getDailyPosts, type DailyPost } from '../../api/daily';
import { getNotifications, type NotificationItem } from '../../api/notification';
import { getTodos, type SpaceTodo } from '../../api/todo';
import { EmptyState } from '../../components/EmptyState';
import { PageShell } from '../../components/PageShell';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { requireLogin } from '../../utils/auth';
import { displayLabel, formatDateTime, getAnniversaryDisplayText, truncate } from '../../utils/format';
import { goDailyCreate, goTodos } from '../../utils/navigation';
import './index.scss';

export default function HomePage() {
  const user = useAuthStore((state) => state.user);
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);
  const requestId = useRef(0);
  const selectedId = useAppStore((state) => state.selectedRelationshipId);
  const relationships = useAppStore((state) => state.relationships);
  const refreshRelationshipsAndTheme = useAppStore((state) => state.refreshRelationshipsAndTheme);
  const refreshUnreadCount = useAppStore((state) => state.refreshUnreadCount);
  const [dailyPosts, setDailyPosts] = useState<DailyPost[]>([]);
  const [anniversaries, setAnniversaries] = useState<Anniversary[]>([]);
  const [todos, setTodos] = useState<SpaceTodo[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  async function loadDashboard() {
    if (!requireLogin()) return;
    const request = ++requestId.current;
    setLoading(true);
    setFailed(false);
    try {
      const rels = await refreshRelationshipsAndTheme();
      if (request !== requestId.current) return;
      const id = useAppStore.getState().selectedRelationshipId;
      const todoSpaces = id ? rels.filter((space) => space.id === id) : rels.slice(0, 3);
      const [daily, dates, notices, tasks] = await Promise.allSettled([
        getDailyPosts({ relationshipId: id, page: 1, size: 3 }),
        getAnniversaries({ relationshipId: id, page: 1, size: 3 }),
        getNotifications({ page: 1, size: 3 }),
        Promise.allSettled(todoSpaces.map((space) => getTodos(space.id, { status: 'TODO', page: 1, size: 5 })))
      ]);
      if (request !== requestId.current) return;
      setDailyPosts(daily.status === 'fulfilled' ? daily.value : []);
      setAnniversaries(dates.status === 'fulfilled' ? dates.value : []);
      setNotifications(notices.status === 'fulfilled' ? notices.value : []);
      setTodos(tasks.status === 'fulfilled'
        ? tasks.value.flatMap((item) => item.status === 'fulfilled' ? item.value : []).slice(0, 5) : []);
    } catch {
      if (request === requestId.current) setFailed(true);
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }

  useDidShow(() => {
    if (!requireLogin()) return;
    fetchCurrentUser().catch(() => undefined);
    refreshUnreadCount().catch(() => undefined);
    loadDashboard();
  });

  return (
    <PageShell>
      <View className="page home-page">
        <SpacePicker onChange={loadDashboard} />
        <View className="home-hero">
          <Image src={sunset} mode="aspectFill" className="scene-image" />
          <View className="home-hero__copy">
            <Text className="home-hero__hello">欢迎回来，{user?.username || 'LifeLink'}</Text>
            <Text className="home-hero__desc">记录我们生活的每一帧</Text>
            {relationships.length > 0 && (
              <Button className="primary-button" onClick={() => goDailyCreate(selectedId)}>＋ 写日常</Button>
            )}
          </View>
        </View>
        {failed ? (
          <EmptyState title="空间加载失败" actionText="重试" onAction={loadDashboard} />
        ) : relationships.length ? (
          <View className="home-actions">
            <Button className="ghost-button" onClick={() => goTodos(selectedId)}>待办清单</Button>
            <Button className="ghost-button" onClick={() => Taro.switchTab({ url: '/pages/anniversaries/index' })}>纪念日</Button>
            <Button className="ghost-button" onClick={() => Taro.navigateTo({ url: '/pages/notifications/index' })}>通知中心</Button>
          </View>
        ) : (
          <EmptyState title={loading ? '加载中...' : '还没有空间'} description="可以先在 Web 端创建或加入空间。" />
        )}
        {!failed && !loading && relationships.length > 0 && (
          <>
            <View className="section-title">
              <Text>最近日常</Text>
              <Text className="muted" onClick={() => Taro.switchTab({ url: '/pages/daily/index' })}>全部</Text>
            </View>
            {dailyPosts.length ? (
              dailyPosts.map((item) => (
                <View className="home-list-card card" key={item.id} onClick={() => Taro.switchTab({ url: '/pages/daily/index' })}>
                  <Text className="home-list-card__title">{item.username || '成员'} · {item.relationshipName || '关系空间'}</Text>
                  <Text className="home-list-card__content">{truncate(item.content, 64)}</Text>
                  {item.images?.[0]?.url ? <Image className="home-list-card__image" src={item.images[0].url} mode="aspectFill" /> : null}
                  <Text className="muted">{formatDateTime(item.createdAt)}</Text>
                </View>
              ))
            ) : (
              <EmptyState title="暂无日常" actionText="发布日常" onAction={() => goDailyCreate(selectedId)} />
            )}

            <View className="section-title">
              <Text>待办清单</Text>
            </View>
            {todos.length ? (
              todos.map((item) => (
                <View className="home-row card" key={item.id} onClick={() => goTodos(item.relationshipId)}>
                  <View>
                    <Text>{item.title}</Text>
                    {!selectedId && <Text className="home-task-space muted">{relationships.find((space) => space.id === item.relationshipId)?.name}</Text>}
                  </View>
                  <Text className="home-tag">{displayLabel(item.priority || 'NORMAL')}</Text>
                </View>
              ))
            ) : (
              <EmptyState title="暂无未完成的待办" />
            )}

            <View className="section-title">
              <Text>最近纪念日</Text>
            </View>
            {anniversaries.length ? (
              anniversaries.map((item) => (
                <View className="home-anniversary card" key={item.id} onClick={() => Taro.switchTab({ url: '/pages/anniversaries/index' })}>
                  {item.backgroundUrl ? <Image className="home-anniversary__bg" src={item.backgroundUrl} mode="aspectFill" /> : null}
                  <View className="home-anniversary__mask">
                    <Text className="home-anniversary__count">{item.dayCount || 0}</Text>
                    <Text>{getAnniversaryDisplayText(item)}</Text>
                  </View>
                </View>
              ))
            ) : (
              <EmptyState title="暂无纪念日" />
            )}
          </>
        )}
        <View className="section-title">
          <Text>最近通知</Text>
          <Text className="muted" onClick={() => Taro.navigateTo({ url: '/pages/notifications/index' })}>全部</Text>
        </View>
        {notifications.length ? (
          notifications.map((item) => (
            <View className={`home-row card ${item.readStatus === 'UNREAD' ? 'home-row--unread' : ''}`} key={item.id} onClick={() => Taro.navigateTo({ url: '/pages/notifications/index' })}>
              <Text>{item.content || item.title}</Text>
              <Text className="muted">{formatDateTime(item.createdAt)}</Text>
            </View>
          ))
        ) : (
          <EmptyState title={loading ? '加载中...' : '暂无通知'} />
        )}
      </View>
    </PageShell>
  );
}

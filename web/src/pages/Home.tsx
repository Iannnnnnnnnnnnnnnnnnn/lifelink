import { CalendarOutlined, CheckSquareOutlined, ReadOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Alert, Button, Skeleton, message } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { getAnniversaries } from '../api/anniversary';
import { getRelationshipActivities } from '../api/activity';
import { getDailyPosts } from '../api/daily';
import type { RelationshipSummary } from '../api/relationship';
import { getSpaceTodos, SpaceTodo, toggleSpaceTodo } from '../api/spaceTodo';
import { ActivityPreviewList } from '../components/dashboard/ActivityPreviewList';
import { AnniversaryPreview } from '../components/dashboard/AnniversaryPreview';
import { DashboardHero } from '../components/dashboard/DashboardHero';
import { DashboardSection } from '../components/dashboard/DashboardSection';
import { QuickActions } from '../components/dashboard/QuickActions';
import { RecentDailyList } from '../components/dashboard/RecentDailyList';
import { TodoPreviewList } from '../components/dashboard/TodoPreviewList';
import { useRelationshipThemeStore } from '../store/relationshipThemeStore';

// Each preview can finish or retry independently of the other requests.
function usePreview<T>(load: () => Promise<{ data: { data: T[] } }>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    load()
      .then(({ data }) => { if (active) setItems(data.data); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load, attempt]);

  return { items, setItems, loading, failed, retry: () => setAttempt((value) => value + 1) };
}

function SpaceDashboard({ space }: { space: RelationshipSummary }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = space.id;
  const base = `/relationships/${id}`;
  const daily = usePreview(useCallback(() => getDailyPosts({ relationshipId: id, page: 1, size: 3 }), [id]));
  const tasks = usePreview(useCallback(() => getSpaceTodos(id, { status: 'TODO', page: 1, size: 5 }), [id]));
  const dates = usePreview(useCallback(() => getAnniversaries({ relationshipId: id, page: 1, size: 3 }), [id]));
  const activities = usePreview(useCallback(() => getRelationshipActivities(id, { page: 1, size: 4 }), [id]));
  const [togglingIds, setTogglingIds] = useState<number[]>([]);
  const [messageApi, contextHolder] = message.useMessage();

  const handleToggleTodo = async (todo: SpaceTodo) => {
    setTogglingIds((ids) => ids.concat(todo.id));
    try {
      const response = await toggleSpaceTodo(id, todo.id);
      tasks.setItems((items) => items.map((item) => item.id === todo.id ? response.data.data : item));
      messageApi.success(t('todo.toggleSuccess'));
    } catch {
      messageApi.error(t('todo.toggleFailed'));
    } finally {
      setTogglingIds((ids) => ids.filter((itemId) => itemId !== todo.id));
    }
  };

  return (
    <>
      {contextHolder}
      <QuickActions space={space} />
      <div className="dashboard-grid">
        <DashboardSection title={t('dashboard.recentDaily')} icon={<ReadOutlined />}
          preview={daily} onViewAll={() => navigate(`/daily?relationshipId=${id}`)}>
          <RecentDailyList items={daily.items} loading={daily.loading} onOpen={(postId) => navigate(`/daily/${postId}`)}
            onCreate={() => navigate(`/daily/create?relationshipId=${id}`)} />
        </DashboardSection>
        <DashboardSection title={t('dashboard.unfinishedTodos')} icon={<CheckSquareOutlined />}
          preview={tasks} onViewAll={() => navigate(`${base}/todos?status=TODO`)}>
          <TodoPreviewList items={tasks.items.filter((todo) => todo.status === 'TODO')}
            loading={tasks.loading} togglingIds={togglingIds} onToggle={handleToggleTodo} />
        </DashboardSection>
        <DashboardSection title={t('dashboard.upcomingAnniversaries')} icon={<CalendarOutlined />}
          preview={dates} onViewAll={() => navigate(`${base}/anniversaries`)}>
          <AnniversaryPreview items={dates.items} loading={dates.loading} onOpen={(dateId) => navigate(`/anniversaries/${dateId}`)} />
        </DashboardSection>
        <DashboardSection title={t('dashboard.recentActivities')} icon={<ThunderboltOutlined />}
          preview={activities} onViewAll={() => navigate(`${base}/activities`)}>
          <ActivityPreviewList items={activities.items} loading={activities.loading}
            onOpen={() => navigate(`${base}/activities`)} />
        </DashboardSection>
      </div>
    </>
  );
}

export function Home() {
  const { t } = useTranslation();
  const space = useOutletContext<RelationshipSummary | undefined>();
  const { relationshipThemeLoaded, loadFailed, fetchRelationshipThemeStatus } = useRelationshipThemeStore();

  if (!relationshipThemeLoaded) return <Skeleton active paragraph={{ rows: 7 }} />;
  if (!space && loadFailed) {
    return (
      <Alert showIcon type="warning" message={t('relationship.loadFailed')}
        action={<Button onClick={fetchRelationshipThemeStatus}>{t('error.retry')}</Button>} />
    );
  }

  return (
    <div className="home-page">
      <DashboardHero space={space} />
      {space ? <SpaceDashboard key={space.id} space={space} /> : <QuickActions />}
    </div>
  );
}

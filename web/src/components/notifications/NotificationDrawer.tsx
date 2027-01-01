import {
  BellOutlined,
  CheckOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Avatar, Button, Drawer, Empty, Popconfirm, Segmented, Select, Typography, message } from 'antd';
import { useEffect, useState, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { RecordFooter, useRecordPages } from '../../hooks/useRecordPages';
import dayjs from 'dayjs';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  deleteNotification,
  getNotificationUnreadCount,
  getNotificationTypes,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationItem,
  type NotificationReadStatus,
} from '../../api/notification';
import { formatDateTime } from '../../utils/date';

type NotificationFilter = 'ALL' | NotificationReadStatus;

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  onReturn: () => void;
  onUnreadCountChange: Dispatch<SetStateAction<number>>;
}

function metadataTargetUrl(notification: NotificationItem) {
  const targetUrl = notification.metadata?.targetUrl;
  return typeof targetUrl === 'string' && targetUrl.startsWith('/') ? targetUrl : null;
}

function getNotificationTarget(notification: NotificationItem) {
  const explicitTarget = metadataTargetUrl(notification);
  if (explicitTarget) return explicitTarget;

  const relationshipId = notification.relationshipId;
  const relatedId = notification.relatedId;
  switch (notification.relatedType) {
    case 'DAILY_POST_COMMENT':
      return notification.metadata?.postId ? `/daily/${notification.metadata.postId}?commentId=${relatedId}` : null;
    case 'DAILY_POST':
      return relatedId ? `/daily/${relatedId}` : '/daily';
    case 'ANNIVERSARY':
      return relatedId ? `/anniversaries/${relatedId}` : '/anniversaries';
    case 'SPACE_TODO':
      return relationshipId ? `/relationships/${relationshipId}/todos?todoId=${relatedId || ''}` : '/relationships';
    case 'RELATIONSHIP':
      return relatedId || relationshipId ? `/relationships/${relatedId || relationshipId}` : '/relationships';
    case 'FOCUS_ROOM':
    case 'FOCUS_SESSION':
      return '/focus';
    case 'REWARD':
    case 'REWARD_REDEMPTION':
      return '/rewards';
    case 'CYCLE_WARNING':
    case 'CYCLE_DAILY_REPORT':
      return relationshipId ? `/relationships/${relationshipId}/cycle-care` : '/cycle-care';
    default:
      return relationshipId ? `/relationships/${relationshipId}` : null;
  }
}

export function NotificationDrawer({ open, onClose, onReturn, onUnreadCountChange }: NotificationDrawerProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const last = useRef<{ key: string; top: number } | null>(null);
  const tools = useRef<HTMLDivElement>(null);
  const showSource = (target: string) => {
    last.current = { key: location.key, top: tools.current?.parentElement?.scrollTop || 0 };
    onClose();
    navigate(target);
  };
  const [filter, setFilter] = useState<NotificationFilter>('ALL');
  const [type, setType] = useState<string>();
  const [types, setTypes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(0);
  const pages = useRecordPages<NotificationItem>(`inbox:${filter}:${type}`, 50, async (page) =>
    (await getNotifications({ readStatus: filter === 'ALL' ? undefined : filter, notificationType: type, page, size: 50 })).data.data, open);
  const { items, loading, error } = pages;
  useEffect(() => {
    if (last.current?.key === location.key) onReturn();
  }, [location.key]);
  useEffect(() => {
    if (!open || loading || !items.length || last.current?.key !== location.key) return;
    const body = tools.current?.parentElement;
    if (body) body.scrollTop = last.current.top;
    last.current = null;
  }, [open, loading, items, location.key]);
  useEffect(() => {
    if (open) getNotificationTypes().then(({ data }) => setTypes(data.data)).catch(() => {});
    return () => { mounted.current++; };
  }, [open, filter, type]);

  const change = async (apply: () => Promise<unknown>, target?: string | null) => {
    if (busy || loading) return;
    const ticket = mounted.current;
    setBusy(true);
    try {
      await apply();
      getNotificationUnreadCount().then(({ data }) => onUnreadCountChange(data.data.count)).catch(() => {});
      if (ticket !== mounted.current) return;
      if (target) {
        showSource(target);
      } else {
        // A read/deletion shifts the offset of every following page.
        await pages.refresh();
      }
    } catch {
      message.error(t('message.operationFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenNotification = (item: NotificationItem) => {
    const url = getNotificationTarget(item);
    if (item.readStatus === 'UNREAD') {
      void change(async () => {
        await markNotificationAsRead(item.id);
        onUnreadCountChange((n) => Math.max(0, n - 1));
      }, url);
    } else if (url) {
      showSource(url);
    }
  };

  const groups = new Map<string, Map<string, NotificationItem[]>>();
  for (const item of items) {
    const age = dayjs().startOf('day').diff(dayjs(item.createdAt).startOf('day'), 'day');
    const when = age <= 0 ? 'today' : age === 1 ? 'yesterday' : 'earlier';
    const category = groups.get(when) ?? new Map<string, NotificationItem[]>();
    const key = item.relationshipId && item.relatedId && item.relatedType
      ? [item.relationshipId, item.relatedType, item.relatedId, item.notificationType].join('/') : String(item.id);
    const batch = category.get(key) ?? [];
    batch.push(item);
    category.set(key, batch);
    groups.set(when, category);
  }

  return (
    <Drawer
      className="notification-drawer"
      width={440}
      title={t('notification.title')}
      open={open}
      onClose={onClose}
      destroyOnHidden
      extra={(
        <Popconfirm title={t('review.globalConfirm')} onConfirm={() => change(async () => {
          await markAllNotificationsAsRead();
          onUnreadCountChange(0);
          message.success(t('notification.markAllSuccess'));
        })}>
          <Button size="small" disabled={busy || loading} icon={<CheckOutlined />}>{t('review.global')}</Button>
        </Popconfirm>
      )}
    >
      <Segmented
        disabled={busy}
        block
        className="notification-filter"
        value={filter}
        onChange={(value) => setFilter(value as NotificationFilter)}
        options={[
          { label: t('common.all'), value: 'ALL' },
          { label: t('notification.unread'), value: 'UNREAD' },
          { label: t('notification.read'), value: 'READ' },
        ]}
      />

      <div className="inbox-tools" ref={tools}>
        <Select allowClear disabled={busy} placeholder={t('review.types')} value={type} onChange={setType}
          options={[...new Set([...types, ...items.map((n) => n.notificationType)])].map((value) =>
            ({ value, label: t(`review.typesMap.${value}`, { defaultValue: value }) }))} />
        <Button icon={<ReloadOutlined />} disabled={busy} loading={loading} onClick={pages.refresh} aria-label={t('common.refresh')} />
      </div>
      {!loading && !error && !items.length && <Empty description={t('empty.noNotifications')} />}
      <div className="notification-list">
        {[...groups].map(([when, category]) => <section key={when}>
          <Typography.Title level={5}>{t(`review.${when}`)}</Typography.Title>
          {[...category].map(([key, batch]) => {
            const rows = batch.map((notification) => {
            const target = getNotificationTarget(notification);
            return (
              <div
                key={notification.id}
                className={`notification-item ${notification.readStatus === 'UNREAD' ? 'is-unread' : ''} ${target ? 'is-clickable' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => void handleOpenNotification(notification)}
                onKeyDown={(event) => {
                  if (event.currentTarget === event.target && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    void handleOpenNotification(notification);
                  }
                }}
              >
                <Avatar
                  className="notification-avatar"
                  src={notification.actorAvatarUrl || undefined}
                  icon={!notification.actorAvatarUrl ? <BellOutlined /> : undefined}
                />
                <div className="notification-copy">
                  <div className="notification-title-row">
                    <Typography.Text strong>{notification.title}</Typography.Text>
                    {notification.readStatus === 'UNREAD' && <span className="notification-unread-dot" />}
                  </div>
                  {notification.content && (
                    <Typography.Paragraph ellipsis={{ rows: 2 }}>{notification.content}</Typography.Paragraph>
                  )}
                  <div className="notification-meta">
                    {notification.relationshipName && <span>{notification.relationshipName}</span>}
                    <span>{formatDateTime(notification.createdAt, t, i18n.resolvedLanguage)}</span>
                  </div>
                </div>
                <Button
                  type="text"
                  danger
                  className="notification-delete"
                  icon={<DeleteOutlined />}
                  aria-label={t('notification.delete')}
                  onClick={(event) => {
                    event.stopPropagation();
                    void change(() => deleteNotification(notification.id));
                  }}
                />
              </div>
            );
            });
            return batch.length === 1 ? rows[0] : (
              <details key={key}>
                <summary>{batch[0].relationshipName} · {batch[0].title} · {t('review.loaded', { count: batch.length })}</summary>
                {rows}
              </details>
            );
          })}
        </section>)}
      </div>
      {(items.length > 0 || loading || error) && <RecordFooter {...pages} />}
    </Drawer>
  );
}

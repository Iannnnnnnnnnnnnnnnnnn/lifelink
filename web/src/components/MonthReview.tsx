import { Button, DatePicker, Drawer, Empty, Skeleton, Space, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { getReview, sourcePath, type MonthReview as Review } from '../api/spaceRecords';
import { useAuthStore } from '../store/authStore';

type Preferences = { cover?: number; hidden: string[] };

function Month({ space, month, change }: { space: number; month: string; change: (value: string) => void }) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user?.id);
  const key = `lifelink:review:${user}:${space}:${month}`;
  const [prefs, setPrefs] = useState<Preferences>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '{}');
      if (Array.isArray(saved.hidden)) return saved;
    } catch { /* Ignore unavailable local preferences. */ }
    return { hidden: [] };
  });
  const update = (next: Preferences) => {
    setPrefs(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep session choices. */ }
  };
  const [data, setData] = useState<Review | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getReview(space, month).then(({ data }) => { if (active) setData(data.data); })
      .catch(() => { if (active) setData(null); });
    return () => { active = false; };
  }, [space, month, attempt]);

  if (data === null) return <Button onClick={() => setAttempt(attempt + 1)}>{t('error.retry')}</Button>;
  if (!data) return <Skeleton active />;
  if (!data.entries.length) return <Empty description={t('review.emptyMonth')}>
    {data.nearestMonth && <Button onClick={() => change(data.nearestMonth!)}>{t('review.nearest')} · {data.nearestMonth}</Button>}
  </Empty>;
  const entries = data.entries.filter((item) => !prefs.hidden.includes(item.type + item.id));
  const photos = data.photos.filter((item) => !prefs.hidden.includes('MOMENT' + item.postId));
  const cover = photos.find((item) => item.id === prefs.cover) || photos[0];
  return <div className="month-review">
    {cover && <Link to={`/daily/${cover.postId}`}><img className="review-cover" src={cover.url} alt={cover.caption} /></Link>}
    <h3>{t('review.summary', { days: new Set(entries.filter((x) => x.type === 'MOMENT').map((x) => x.date)).size,
      tasks: entries.filter((x) => x.type === 'TODO').length })}</h3>
    <Typography.Paragraph type="secondary">{t('review.rules')}</Typography.Paragraph>
    {photos.length > 1 && <>
      <p>{t('review.cover')}</p>
      <Space wrap>{photos.map((photo) => <button key={photo.id} className="cover-option" type="button"
        aria-pressed={cover.id === photo.id} onClick={() => update({ ...prefs, cover: photo.id })}>
        <img width={50} height={50} loading="lazy" src={photo.url} alt={photo.caption} />
      </button>)}</Space>
    </>}
    {prefs.hidden.length > 0 && <Button onClick={() => update({ ...prefs, hidden: [] })}>{t('review.reset')}</Button>}
    {entries.map((item) => <div className="review-item" key={item.type + item.id}>
      <Link to={sourcePath(space, item.type, item.id)!}>
        <small>{item.date} · {t(`review.sources.${item.type}`)}</small><br />{item.title}
      </Link>
      <Button size="small" type="text" onClick={() => update({ ...prefs, hidden: [...prefs.hidden, item.type + item.id] })}>
        {t('review.exclude')}
      </Button>
    </div>)}
  </div>;
}

export function MonthReview({ space }: { space: number }) {
  const { t } = useTranslation();
  const [query, setQuery] = useSearchParams();
  const user = useAuthStore((state) => state.user?.id);
  const month = query.get('review') || '';
  const change = (value: string) => setQuery(value ? { review: value } : {}, { replace: true });
  return <>
    <Button onClick={() => change(dayjs().format('YYYY-MM'))}>{t('review.month')}</Button>
    <Drawer title={t('review.month')} width={540} open={!!month} onClose={() => change('')}>
      <DatePicker picker="month" allowClear={false} value={dayjs(month || undefined)} onChange={(v) => change(v.format('YYYY-MM'))} />
      {user && month && <Month key={user + ':' + month} space={space} month={month} change={change} />}
    </Drawer>
  </>;
}

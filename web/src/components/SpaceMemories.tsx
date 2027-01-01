import { CalendarOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Button, Skeleton, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { getDailyPosts } from '../api/daily';
import { getAnniversaries } from '../api/anniversary';
import { getPhotos, getNextPlan } from '../api/spaceRecords';

interface Feature { id: number; text: string; date: string; url?: string }

export function SpaceMemories({ space }: { space: number }) {
  const { t } = useTranslation();
  const [feature, setFeature] = useState<Feature | null>();
  const [next, setNext] = useState<{ title: string; date: string }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    Promise.allSettled([getNextPlan(space), getAnniversaries({ relationshipId: space, size: 1 })]).then(([plan, dates]) => {
      if (!live) return;
      const event = plan.status === 'fulfilled' ? plan.value.data.data : null;
      const date = dates.status === 'fulfilled' ? dates.value.data.data[0] : null;
      const anniversary = date && date.displayType !== 'PASSED'
        ? { title: date.title, date: dayjs().add(date.dayCount, 'day').format('YYYY-MM-DD') } : null;
      setNext(anniversary && (!event || anniversary.date <= event.date) ? anniversary : event || undefined);
      if (plan.status === 'rejected' || dates.status === 'rejected') setFailed(true);
    });
    Promise.allSettled([getPhotos(space, { size: 1 }), getDailyPosts({ relationshipId: space, size: 1 })]).then(([album, posts]) => {
      if (!live) return;
      const photo = album.status === 'fulfilled' ? album.value.data.data[0] : null;
      const post = posts.status === 'fulfilled' ? posts.value.data.data[0] : null;
      if (album.status === 'rejected' || posts.status === 'rejected') setFailed(true);
      setFeature(photo ? { id: photo.postId, date: photo.createdAt, text: photo.caption, url: photo.url }
        : post ? { id: post.id, date: post.createdAt, text: post.content, url: post.images?.[0]?.url }
        : posts.status === 'fulfilled' ? null : undefined);
    });
    return () => { live = false; };
  }, [space, attempt]);
  return <div className="space-memories">
    {next && <Link className="next-plan" to={`/relationships/${space}/calendar?date=${next.date}`}>
      <span><CalendarOutlined /> {t('review.nextPlan')}</span>
      <strong>{next.title}</strong>
      <time>{next.date} <ArrowRightOutlined /></time>
    </Link>}
    {feature ? <Link className="featured-post" to={`/daily/${feature.id}`}>
      {feature.url && <img src={feature.url} alt={feature.text.slice(0, 40)} onError={(event) => { event.currentTarget.hidden = true; }} />}
      <div>
        <small>{t('review.memory')} · {feature.date.slice(0, 10)}</small>
        <Typography.Paragraph ellipsis={{ rows: 4 }}>{feature.text}</Typography.Paragraph>
        <strong>{t('review.original')} <ArrowRightOutlined /></strong>
      </div>
    </Link> : feature === null ? <Link to={`/daily/create?relationshipId=${space}`}>{t('review.first')}</Link> : !failed && <Skeleton active />}
    {failed && <Button onClick={() => setAttempt(attempt + 1)}>{t('error.retry')}</Button>}
  </div>;
}

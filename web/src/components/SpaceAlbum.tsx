import { Button, Card, DatePicker, Empty, Modal, Select, Space } from 'antd';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { request } from '../api/request';
import { getPhotos, type SpacePhoto } from '../api/spaceRecords';
import { getRelationshipMembers, type RelationshipMember } from '../api/relationship';
import { RecordFooter, useRecordPages } from '../hooks/useRecordPages';
import { Photo } from './PhotoGrid';

function Thumbnail({ item, open }: { item: SpacePhoto; open: () => void }) {
  const tile = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let url = '';
    let live = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      request.get<Blob>(item.thumbnailUrl, { responseType: 'blob' }).then(({ data }) => {
        if (live) {
          url = URL.createObjectURL(data);
          setSrc(url);
        }
      }).catch((error) => {
        if (live && error.response?.status === 415) setSrc(item.url);
        else if (live) setSrc('');
      });
    }, { rootMargin: '180px' });
    observer.observe(tile.current!);
    return () => { live = false; observer.disconnect(); if (url) URL.revokeObjectURL(url); };
  }, [item.thumbnailUrl, item.url]);
  const { t } = useTranslation();
  return <div ref={tile} className="album-thumb">
    {src ? <Photo src={src} alt={item.author + ' · ' + item.createdAt.slice(0, 10)} onOpen={open} />
      : src === '' && <Button onClick={open}>{t('error.retry')}</Button>}
  </div>;
}

export function SpaceAlbum({ space }: { space: number }) {
  const { t } = useTranslation();
  const [query, setQuery] = useSearchParams();
  const [members, setMembers] = useState<RelationshipMember[]>([]);
  const [index, setIndex] = useState<number>();
  const month = query.get('month') || undefined;
  const author = Number(query.get('author')) || undefined;
  const cursors = useRef<number[]>([]);
  const pages = useRecordPages<SpacePhoto>(`album:${space}:${month}:${author}`, 36, async (page) => {
    const { data } = await getPhotos(space, { month, author, size: 36, before: page === 1 ? undefined : cursors.current[page - 1] });
    cursors.current[page] = data.data[data.data.length - 1]?.id || 0;
    return data.data;
  });
  const photos = pages.items;
  const current = index !== undefined ? photos[index] : undefined;
  useEffect(() => {
    getRelationshipMembers(space).then(({ data }) => setMembers(data.data)).catch(() => setMembers([]));
  }, [space]);
  useEffect(() => {
    if (index === undefined) return;
    const move = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' && index + 1 < photos.length) setIndex(index + 1);
      if (event.key === 'ArrowLeft' && index > 0) setIndex(index - 1);
    };
    window.addEventListener('keydown', move);
    return () => window.removeEventListener('keydown', move);
  }, [index, photos.length]);
  const filter = (key: string, value?: string) => {
    const next = new URLSearchParams(query);
    if (value) next.set(key, value); else next.delete(key);
    setQuery(next, { replace: true });
  };
  return <Card>
    <Space wrap>
      <DatePicker aria-label={t('calendar.month')} picker="month" value={month ? dayjs(month) : null} onChange={(d) => filter('month', d?.format('YYYY-MM'))} />
      <Select aria-label={t('relationship.user')} allowClear placeholder={t('relationship.user')} className="relationship-filter" value={author}
        options={members.map((m) => ({ label: m.nickname || m.username, value: m.userId }))}
        onChange={(id) => filter('author', id?.toString())} />
    </Space>
    <div className="album-grid">{photos.map((item, i) => {
      const label = item.createdAt.slice(0, 7);
      return <div className="album-cell" key={item.id}>
        {label !== photos[i - 1]?.createdAt.slice(0, 7) && <h3>{label}</h3>}
        <Thumbnail item={item} open={() => setIndex(i)} />
      </div>;
    })}</div>
    {photos.length || pages.loading || pages.error ? <RecordFooter {...pages} /> :
      <Empty description={<Link to={`/daily/create?relationshipId=${space}`}>{t('review.writePhoto')}</Link>} />}
    <Modal open={!!current} onCancel={() => setIndex(undefined)} width="min(1080px, 96vw)" centered className="album-viewer" footer={null}
      title={current && `${current.author} · ${current.createdAt.slice(0, 10)}`}>
      {current && index !== undefined && <>
        <img className="album-original" src={current.url} alt={current.caption} />
        <div className="album-controls">
          <Button aria-label={t('review.prev')} icon={<LeftOutlined />} disabled={!index} onClick={() => setIndex(index - 1)} />
          <Link to={`/daily/${current.postId}`}>{t('review.original')}</Link>
          <Button aria-label={t('review.next')} icon={<RightOutlined />} disabled={index === photos.length - 1} onClick={() => setIndex(index + 1)} />
        </div>
      </>}
    </Modal>
  </Card>;
}

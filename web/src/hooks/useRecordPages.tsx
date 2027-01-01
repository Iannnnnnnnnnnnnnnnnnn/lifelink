import { Button, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { getPageErrorType, type PageErrorType } from '../utils/error';

// Remember depth only. Returning to a list always rechecks access and deletions.
export function useRecordPages<T extends { id: number }>(
  filter: string, size: number, fetchPage: (page: number) => Promise<T[]>, enabled = true, restore = true,
) {
  const location = useLocation();
  const key = `lifelink:depth:${location.key}:${filter}`;
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PageErrorType | null>(null);
  const [more, setMore] = useState(false);
  const depth = useRef(0);
  const sequence = useRef(0);
  const retry = useRef<() => void>(() => {});
  const read = async (start: number, end: number) => {
    const ticket = ++sequence.current;
    setLoading(true);
    setError(null);
    retry.current = () => void read(start, end);
    try {
      const rows: T[] = [];
      for (let page = start; page <= end; page++) {
        const batch = await fetchPage(page);
        if (ticket !== sequence.current) return;
        rows.push(...batch);
        if (batch.length < size || page === end) {
          depth.current = page;
          if (restore) sessionStorage.setItem(key, String(page));
          setMore(batch.length >= size);
          break;
        }
      }
      setItems((prev) => Array.from(new Map((start === 1 ? rows : [...prev, ...rows]).map((item) => [item.id, item])).values()));
    } catch (err) {
      if (ticket === sequence.current) {
        setError(getPageErrorType(err));
        if (start === 1) setItems([]);
      }
    } finally {
      if (ticket === sequence.current) setLoading(false);
    }
  };

  useEffect(() => {
    depth.current = 0;
    setItems([]);
    setMore(false);
    if (enabled) void read(1, restore ? Number(sessionStorage.getItem(key)) || 1 : 1);
    return () => { sequence.current++; };
  }, [filter, enabled]);
  return {
    items, setItems, loading, error, more, refresh: () => read(1, depth.current || 1),
    next: () => error ? retry.current() : read(depth.current + 1, depth.current + 1),
  };
}

export function RecordFooter({ more, loading, error, next }: {
  more: boolean; loading: boolean; error: PageErrorType | null; next: () => void;
}) {
  const { t } = useTranslation();
  return <div className="record-footer" role="status">
    {more || loading || error
      ? <Button onClick={next} loading={loading}>{t(error ? 'error.retry' : 'review.older')}</Button>
      : <Typography.Text type="secondary">{t('review.end')}</Typography.Text>}
  </div>;
}

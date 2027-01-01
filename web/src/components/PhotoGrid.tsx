import { Button, Image } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DailyPostImage } from '../api/daily';

export function Photo({ src, alt, onOpen }: { src: string; alt: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return failed ? <Button onClick={() => { setAttempt(attempt + 1); setFailed(false); }}>{t('error.retry')}</Button>
    : <button type="button" className="photo-tile" onClick={onOpen}>
        <Image key={attempt} loading="lazy" src={src} alt={alt || t('review.photos')} preview={false}
          onError={() => setFailed(true)} />
      </button>;
}

export function PhotoGrid({ images }: { images?: DailyPostImage[] }) {
  const [current, setCurrent] = useState(0);
  const [visible, setVisible] = useState(false);
  if (!images?.length) return null;
  const cols = images.length === 1 ? 1 : [2, 4].includes(images.length) ? 2 : 3;
  return <div className={`photo-grid cols-${cols}`} onClick={(e) => e.stopPropagation()}>
    <Image.PreviewGroup items={images.map((item) => item.url)}
      preview={{ visible, current, onChange: setCurrent, onVisibleChange: setVisible }}>
      {images.map((item, i) => <Photo key={item.sortOrder} onOpen={() => { setCurrent(i); setVisible(true); }} src={item.url} alt={item.originalName} />)}
    </Image.PreviewGroup>
  </div>;
}

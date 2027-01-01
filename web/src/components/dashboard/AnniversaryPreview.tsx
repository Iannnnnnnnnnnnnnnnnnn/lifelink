import { Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Anniversary } from '../../api/anniversary';
import { getAnniversaryDisplayText } from '../../utils/anniversary';
import { EmptyState } from '../decorations/EmptyState';

interface AnniversaryPreviewProps {
  items: Anniversary[];
  loading: boolean;
  onOpen: (id: number) => void;
}

export function AnniversaryPreview({ items, loading, onOpen }: AnniversaryPreviewProps) {
  const { t } = useTranslation();

  if (loading) {
    return <Skeleton active paragraph={{ rows: 4 }} />;
  }

  if (items.length === 0) {
    return <EmptyState description={t('dashboard.noAnniversaries')} />;
  }

  return (
    <div className="dashboard-anniversary-grid">
      {items.slice(0, 3).map((item) => (
        <button
          key={item.id}
          type="button"
          className={`dashboard-anniversary-card dashboard-anniversary-${item.displayType.toLowerCase()}`}
          onClick={() => onOpen(item.id)}
        >
          {item.backgroundUrl && <img src={item.backgroundUrl} alt="" />}
          <time dateTime={item.anniversaryDate}>{item.anniversaryDate.slice(5, 10).replace('-', ' / ')}</time>
          <strong aria-hidden="true">{item.dayCount}</strong>
          <span>{getAnniversaryDisplayText(item, t)}</span>
        </button>
      ))}
    </div>
  );
}

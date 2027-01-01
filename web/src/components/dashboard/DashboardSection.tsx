import { RightOutlined } from '@ant-design/icons';
import { Button, Card } from 'antd';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface DashboardSectionProps {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  preview: { failed: boolean; retry: () => void };
  onViewAll: () => void;
}

export function DashboardSection({ title, icon, children, preview, onViewAll }: DashboardSectionProps) {
  const { t } = useTranslation();
  return (
    <Card
      className="dashboard-section"
      title={<h2>{icon}{title}</h2>}
      extra={<Button type="text" size="small" onClick={onViewAll}>{t('dashboard.viewAll')}<RightOutlined /></Button>}
    >
      {preview.failed ? (
        <div className="preview-error" role="alert">
          {t('error.serverTitle')} <Button onClick={preview.retry}>{t('error.retry')}</Button>
        </div>
      ) : children}
    </Card>
  );
}

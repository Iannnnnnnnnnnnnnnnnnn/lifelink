import { LeftOutlined, PlusOutlined, ReloadOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import type { TFunction } from 'i18next';
import type { Dayjs } from 'dayjs';
import { formatMonthTitle } from './calendarUtils';

interface CalendarHeaderProps {
  month: Dayjs;
  loading?: boolean;
  isMobile?: boolean;
  language?: string;
  t: TFunction;
  onToday: () => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onRefresh: () => void;
  onCreateEvent: () => void;
}

export function CalendarHeader({
  month,
  loading,
  isMobile,
  language,
  t,
  onToday,
  onPreviousMonth,
  onNextMonth,
  onRefresh,
  onCreateEvent,
}: CalendarHeaderProps) {
  return (
    <div className="calendar-header">
      <div className="calendar-title-block">
        <Typography.Title level={1}>{t('calendar.title')}</Typography.Title>
        <Typography.Text>{t('calendar.subtitle')}</Typography.Text>
      </div>
      <div className="calendar-header-controls">
        <div className="calendar-month-nav">
          <Button aria-label={t('calendar.previousMonth')} icon={<LeftOutlined />} onClick={onPreviousMonth} />
          <div className="calendar-current-month">{formatMonthTitle(month, language)}</div>
          <Button aria-label={t('calendar.nextMonth')} icon={<RightOutlined />} onClick={onNextMonth} />
        </div>
        <div className="calendar-actions">
          <Button onClick={onToday}>{t('calendar.today')}</Button>
          <Button icon={<ReloadOutlined />} loading={loading} onClick={onRefresh} aria-label={t('common.refresh')}>
            {!isMobile && t('common.refresh')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={onCreateEvent}>{t('calendar.addEvent')}</Button>
        </div>
      </div>
    </div>
  );
}

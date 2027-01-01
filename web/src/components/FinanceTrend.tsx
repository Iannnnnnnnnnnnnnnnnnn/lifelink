import { Button, Card, Empty, Skeleton } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { init, use } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { getMonthlyFinanceSummary, type MonthlyFinanceSummary } from '../api/accounting';
import { useRelationshipThemeStore } from '../store/relationshipThemeStore';

use([BarChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer]);

type Month = MonthlyFinanceSummary & { month: string };

function TrendChart({ rows }: { rows: Month[] }) {
  const element = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();
  const colorful = useRelationshipThemeStore((state) => state.hasCoupleRelationship);
  const income = t('finance.income');
  const expense = t('finance.expense');
  const language = i18n.resolvedLanguage;
  useEffect(() => {
    const node = element.current!;
    const styles = getComputedStyle(node);
    const token = (name: string) => styles.getPropertyValue('--ll-' + name).trim();
    const chart = init(node, undefined, { renderer: 'svg' });
    const format = new Intl.NumberFormat(language, { notation: 'compact' });
    chart.setOption({
      animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      animationDuration: 380,
      color: [token('chart-income'), token('chart-expense')],
      textStyle: { fontFamily: styles.fontFamily, color: token('text-muted') },
      grid: { top: 52, bottom: 30, left: 54, right: 8 },
      legend: { top: 0, left: 0, itemGap: 24, itemWidth: 12, itemHeight: 12, textStyle: { color: token('body') } },
      tooltip: {
        trigger: 'axis', confine: true, borderWidth: 0, padding: 14, backgroundColor: token('surface'),
        textStyle: { fontSize: 14, color: token('text') },
        extraCssText: 'border-radius:16px;box-shadow:var(--ll-shadow-md)',
        axisPointer: { type: 'shadow', shadowStyle: { color: token('surface-muted') } },
      },
      xAxis: {
        type: 'category', axisLine: { show: false }, axisTick: { show: false },
        data: rows.map((row) => dayjs(row.month).locale(language === 'en-US' ? 'en' : 'zh-cn').format('MMM')),
        axisLabel: { color: token('text-muted'), hideOverlap: true },
      },
      yAxis: {
        type: 'value', splitNumber: 4, splitLine: { lineStyle: { color: token('border-soft') } },
        axisLabel: { color: token('text-muted'), formatter: (value: number) => format.format(value) },
      },
      series: [income, expense].map((name, index) => ({
        type: 'bar', name, barMaxWidth: 28, barGap: '18%', itemStyle: { borderRadius: [6, 6, 0, 0] },
        data: rows.map((row) => index === 0 ? row.totalIncome : row.totalExpense),
      })),
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(node);
    return () => { observer.disconnect(); chart.dispose(); };
  }, [rows, income, expense, colorful, language]);

  return <div ref={element} className="finance-trend" role="img"
    aria-label={rows.map((row) => [row.month, income, row.totalIncome, expense, row.totalExpense].join(' ')).join(' / ')} />;
}

interface TrendProps {
  accountBookId?: number;
  relationshipId?: number;
  current: MonthlyFinanceSummary;
  month: string;
}

export default function FinanceTrend({ accountBookId, relationshipId, current, month }: TrendProps) {
  const { t } = useTranslation();
  const [history, setHistory] = useState<Month[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setHistory(undefined);
    setFailed(false);
    // Use exactly the same ledger scope as the summary. The recent transactions list is paginated.
    const months = Array.from({ length: 5 }, (_, i) => dayjs(month).subtract(5 - i, 'month').format('YYYY-MM'));
    Promise.all(months.map(async (key) => {
      const { data } = await getMonthlyFinanceSummary({ accountBookId, relationshipId, month: key });
      return { month: key, ...data.data };
    })).then((result) => { if (live) setHistory(result); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [month, accountBookId, relationshipId, attempt, current]);

  const rows = [...(history || []), { month, ...current }];
  return (
    <Card title={t('finance.trend')}>
      {failed ? <div className="preview-error" role="alert">{t('error.serverTitle')}
        <Button onClick={() => setAttempt((n) => n + 1)}>{t('error.retry')}</Button></div>
        : !history ? <Skeleton active /> : rows.some((row) => row.totalIncome || row.totalExpense)
          ? <TrendChart rows={rows} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('finance.noTrend')} />}
    </Card>
  );
}

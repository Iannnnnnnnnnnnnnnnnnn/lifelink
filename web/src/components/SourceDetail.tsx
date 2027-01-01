import { Alert, Modal, Skeleton } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { getSpaceTransaction } from '../api/accounting';
import { getSpaceTodoDetail } from '../api/spaceTodo';
import { formatDateTime } from '../utils/date';
import { getTransactionTypeLabel, getTodoStatusLabel } from '../utils/display';

export function SourceDetail({ spaceId, kind }: { spaceId: number; kind: 'todoId' | 'transactionId' }) {
  const [params, setParams] = useSearchParams();
  const id = Number(params.get(kind));
  const { t, i18n } = useTranslation();
  const [record, setRecord] = useState<{ title: string; meta: string; text?: string } | null>();
  useEffect(() => {
    let active = true;
    setRecord(undefined);
    if (!id || !spaceId) return;
    const load = async () => {
      if (kind === 'todoId') {
        const { data: { data } } = await getSpaceTodoDetail(spaceId, id);
        if (data.relationshipId !== spaceId || data.id !== id) throw Error();
        const date = data.completedAt || data.dueTime || data.createdAt;
        return { title: data.title, meta: getTodoStatusLabel(t, data.status) + ' · ' + formatDateTime(date, t, i18n.resolvedLanguage), text: data.content };
      }
      const { data: { data } } = await getSpaceTransaction(id, spaceId);
      if (data.relationshipId !== spaceId || data.id !== id ||
        (params.has('accountBookId') && Number(params.get('accountBookId')) !== data.accountBookId)) throw Error();
      return { title: data.title, meta: [data.accountBookName, getTransactionTypeLabel(t, data.type), data.amount,
        formatDateTime(data.transactionTime, t, i18n.resolvedLanguage)].join(' · '), text: data.note };
    };
    load().then((value) => { if (active) setRecord(value); }).catch(() => { if (active) setRecord(null); });
    return () => { active = false; };
  }, [id, kind, params, spaceId, t, i18n.resolvedLanguage]);

  return <Modal open={!!id && !!spaceId} title={record?.title} footer={null} onCancel={() => {
    const next = new URLSearchParams(params);
    next.delete(kind);
    setParams(next, { replace: true });
  }}>
    {record === null ? <Alert type="warning" message={t('review.gone')} /> : record
      ? <><p>{record.meta}</p><p className="daily-content">{record.text}</p></> : <Skeleton active />}
  </Modal>;
}

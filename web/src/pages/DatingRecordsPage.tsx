import {
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  HeartOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Button, Card, DatePicker, Descriptions, Form, Input, List, message, Modal, Select, Space, Statistic, Tag, Typography } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PhotoGrid } from '../components/PhotoGrid';
import { RecordFooter, useRecordPages } from '../hooks/useRecordPages';
import { getDailyPosts, getDailyPostDetail, type DailyPost } from '../api/daily';
import type { RelationshipSummary } from '../api/relationship';
import { getCalendarDay } from '../api/calendar';
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import {
  createDatingRecord,
  DatingRecord,
  deleteDatingRecord,
  getDatingRecord,
  getDatingRecords,
  updateDatingRecord,
} from '../api/datingRecord';
import { ConfirmAction } from '../components/common/ConfirmAction';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { formatDate, formatDateTime } from '../utils/date';
import { getPageErrorType, PageErrorType } from '../utils/error';

interface DatingRecordFormValues {
  datingDate: Dayjs;
  activities: string[];
  location?: string;
  note?: string;
}

export function DatingRecordsPage() {
  const { t, i18n } = useTranslation();
  const params = useParams();
  const relationshipId = Number(params.relationshipId);
  const [query, setQuery] = useSearchParams();
  const space = useOutletContext<RelationshipSummary>();
  const couple = space?.id === relationshipId && space.type === 'COUPLE';
  const [source, setSource] = useState<DailyPost>();
  const [planId, setPlanId] = useState<number>();
  const [picking, setPicking] = useState(false);
  const picker = useRecordPages<DailyPost>(`pick:${relationshipId}`, 20,
    async (page) => (await getDailyPosts({ relationshipId, page, size: 20 })).data.data, picking, false);
  const [records, setRecords] = useState<DatingRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pageError, setPageError] = useState<PageErrorType | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DatingRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<DatingRecord | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [form] = Form.useForm<DatingRecordFormValues>();
  const [messageApi, contextHolder] = message.useMessage();

  const loadData = async () => {
    if (!Number.isFinite(relationshipId)) return;
    setLoading(true);
    try {
      const response = await getDatingRecords(relationshipId);
      setRecords(response.data.data.records);
      setTotal(response.data.data.total);
      setPageError(null);
    } catch (error) {
      setPageError(getPageErrorType(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [relationshipId]);

  const openCreate = () => {
    setSource(undefined);
    setPlanId(undefined);
    setEditingRecord(null);
    form.setFieldsValue({ datingDate: dayjs(), activities: [], location: undefined, note: undefined });
    setFormOpen(true);
  };

  const openEdit = (record: DatingRecord) => {
    setEditingRecord(record);
    form.setFieldsValue({
      datingDate: dayjs(record.datingDate),
      activities: record.activities,
      location: record.location,
      note: record.note,
    });
    setFormOpen(true);
  };

  const openView = (record: DatingRecord) => setQuery({ recordId: String(record.id) });
  const closeView = () => {
    setViewingRecord(null);
    setQuery({}, { replace: true });
  };
  useEffect(() => {
    let live = true;
    const id = Number(query.get('recordId'));
    const plan = Number(query.get('planId'));
    const date = query.get('date');
    setViewingRecord(null);
    setViewLoading(false);
    if (id) {
      setViewLoading(true);
      getDatingRecord(id).then(({ data }) => {
        if (data.data.relationshipId !== relationshipId) throw Error();
        if (live) setViewingRecord(data.data);
      }).catch(() => { if (live) messageApi.error(t('review.gone')); })
        .finally(() => { if (live) setViewLoading(false); });
    } else if (couple && plan && date) {
      getCalendarDay({ relationshipId, date }).then(({ data }) => {
        const event = data.data.items.find((item) => item.targetType === 'CALENDAR_EVENT' && item.id === plan
          && item.metadata?.eventType === 'APPOINTMENT');
        if (!event) throw Error();
        if (!live) return;
        if (event.metadata?.recordId) {
          setQuery({ recordId: String(event.metadata.recordId) }, { replace: true });
          return;
        }
        openCreate();
        setPlanId(plan);
        form.setFieldsValue({ datingDate: dayjs(date), activities: [event.title] });
      }).catch(() => { if (live) messageApi.error(t('review.gone')); });
    } else if (query.has('create')) openCreate();
    return () => { live = false; };
  }, [query, relationshipId, couple]);

  const handleSubmit = async (values: DatingRecordFormValues) => {
    if (submitting) return;
    const activities = Array.from(new Set(values.activities.map((item) => item.trim()).filter(Boolean)));
    setSubmitting(true);
    try {
      const payload = {
        datingDate: values.datingDate.format('YYYY-MM-DD'),
        activities,
        location: values.location?.trim() || undefined,
        note: values.note?.trim() || undefined,
      };
      if (editingRecord) {
        await updateDatingRecord(editingRecord.id, payload);
        messageApi.success(t('datingRecord.updateSuccess'));
      } else {
        const result = await createDatingRecord({ relationshipId, ...payload,
          dailyPostId: source?.id, calendarEventId: planId });
        setQuery({ recordId: String(result.data.data.id) }, { replace: true });
        messageApi.success(t('datingRecord.createSuccess'));
      }
      setFormOpen(false);
      setEditingRecord(null);
      form.resetFields();
      await loadData();
    } catch (error) {
      messageApi.error(t(editingRecord ? 'datingRecord.updateFailed' : 'datingRecord.createFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (record: DatingRecord) => {
    try {
      await deleteDatingRecord(record.id);
      messageApi.success(t('datingRecord.deleteSuccess'));
      if (viewingRecord?.id === record.id) {
        setViewingRecord(null);
      }
      await loadData();
    } catch (error) {
      messageApi.error(t('datingRecord.deleteFailed'));
    }
  };

  return (
    <Space direction="vertical" size={16} className="page-wide dating-record-page">
      {contextHolder}
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{t('datingRecord.title')}</Typography.Title>
          <Typography.Text type="secondary">{t('datingRecord.subtitle')}</Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} loading={loading} onClick={loadData}>
            {t('common.refresh')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            {t('datingRecord.create')}
          </Button>
        </Space>
      </div>

      <Card className="dating-record-summary">
        <div className="dating-record-summary-content">
          <div className="dating-record-summary-icon"><HeartOutlined /></div>
          <div>
            <Typography.Text type="secondary">{t('datingRecord.totalLabel')}</Typography.Text>
            <Statistic value={total} suffix={t('datingRecord.times')} />
          </div>
          <Typography.Text className="dating-record-summary-copy">{t('datingRecord.totalHint')}</Typography.Text>
        </div>
      </Card>

      {pageError ? (
        <ErrorState type={pageError} onRetry={loadData} />
      ) : (
        <Card loading={loading && records.length === 0} className="dating-record-list-card">
          {records.length === 0 && !loading ? (
            <EmptyState
              title={t('datingRecord.emptyTitle')}
              description={t('datingRecord.emptyDescription')}
              action={<Space wrap>
                {couple && <Button onClick={() => setPicking(true)}>{t('review.fromDaily')}</Button>}
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>{t('review.date')}</Button>
              </Space>}
            />
          ) : (
            <List
              dataSource={records}
              renderItem={(record) => (
                <List.Item
                  className="dating-record-item"
                  actions={[
                    <Button key="view" type="link" icon={<EyeOutlined />} onClick={() => openView(record)}>{t('common.view')}</Button>,
                    <Button key="edit" type="link" icon={<EditOutlined />} onClick={() => openEdit(record)}>{t('common.edit')}</Button>,
                    <ConfirmAction key="delete" title={t('datingRecord.confirmDelete')} onConfirm={() => handleDelete(record)}>
                      <Button type="link" danger icon={<DeleteOutlined />}>{t('common.delete')}</Button>
                    </ConfirmAction>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={<div className="dating-record-sequence">{t('datingRecord.sequence', { count: record.sequenceNumber })}</div>}
                    title={
                      <Space wrap>
                        <CalendarOutlined />
                        <span>{formatDate(record.datingDate, t, i18n.resolvedLanguage)}</span>
                        {record.location && <Typography.Text type="secondary"><EnvironmentOutlined /> {record.location}</Typography.Text>}
                      </Space>
                    }
                    description={
                      <Space direction="vertical" size={8} className="full-width">
                        <Space wrap>{record.activities.map((activity) => <Tag key={activity} color="magenta">{activity}</Tag>)}</Space>
                        {record.note && <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }}>{record.note}</Typography.Paragraph>}
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </Card>
      )}

      <Modal open={picking} title={t('review.fromDaily')} onCancel={() => setPicking(false)} footer={null}>
        <List dataSource={picker.items} loading={picker.loading} renderItem={(post) => (
          <List.Item>
            <button type="button" className="post-picker" onClick={() => {
              if (!formOpen) openCreate();
              setSource(post);
              if (!formOpen || !planId) form.setFieldsValue({ datingDate: dayjs(post.createdAt), activities: [post.content.slice(0, 50)] });
              setPicking(false);
            }}>
              {post.images[0] && <img width={56} height={56} src={post.images[0].url} alt="" loading="lazy" />}
              <span>{post.createdAt.slice(0, 10)} · {post.content.slice(0, 60)}</span>
            </button>
          </List.Item>
        )} />
        <RecordFooter {...picker} />
      </Modal>
      <Modal
        title={editingRecord ? t('datingRecord.edit') : t('datingRecord.create')}
        open={formOpen}
        confirmLoading={submitting}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        onOk={() => form.submit()}
        onCancel={() => {
          setFormOpen(false);
          setQuery({}, { replace: true });
          setEditingRecord(null);
          form.resetFields();
        }}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          {couple && !editingRecord && <Form.Item>
            <Button onClick={() => setPicking(true)}>{t('review.fromDaily')}</Button>
            {source && <>
              <Button type="text" onClick={() => setSource(undefined)}>{t('review.unlink')}</Button>
              <p>{source.content.slice(0, 100)}</p>
              <PhotoGrid images={source.images} />
            </>}
          </Form.Item>}
          <Form.Item name="datingDate" label={t('datingRecord.date')} rules={[{ required: true, message: t('datingRecord.dateRequired') }]}>
            <DatePicker className="full-width" />
          </Form.Item>
          <Form.Item
            name="activities"
            label={t('datingRecord.activities')}
            extra={t('datingRecord.activitiesHint')}
            rules={[
              { required: true, type: 'array', min: 1, message: t('datingRecord.activitiesRequired') },
              {
                validator: (_, value?: string[]) => {
                  if ((value?.length || 0) > 20) return Promise.reject(new Error(t('datingRecord.activitiesCountLimit')));
                  if (value?.some((item) => item.trim().length > 100)) return Promise.reject(new Error(t('datingRecord.activityLengthLimit')));
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Select mode="tags" tokenSeparators={[',', '，']} placeholder={t('datingRecord.activitiesPlaceholder')} />
          </Form.Item>
          <Form.Item name="location" label={t('datingRecord.location')} rules={[{ max: 200, message: t('datingRecord.locationLength') }]}>
            <Input prefix={<EnvironmentOutlined />} placeholder={t('datingRecord.locationPlaceholder')} />
          </Form.Item>
          <Form.Item name="note" label={t('datingRecord.note')} rules={[{ max: 2000, message: t('datingRecord.noteLength') }]}>
            <Input.TextArea rows={4} placeholder={t('datingRecord.notePlaceholder')} showCount maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={viewingRecord ? t('datingRecord.sequence', { count: viewingRecord.sequenceNumber }) : t('datingRecord.detail')}
        open={Boolean(viewingRecord) || viewLoading}
        footer={viewingRecord ? [
          <Button key="close" onClick={closeView}>{t('common.close')}</Button>,
          <Button key="edit" type="primary" icon={<EditOutlined />} onClick={() => {
            const record = viewingRecord;
            closeView();
            openEdit(record);
          }}>{t('common.edit')}</Button>,
        ] : null}
        loading={viewLoading}
        onCancel={closeView}
      >
        {viewingRecord && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label={t('datingRecord.date')}>{formatDate(viewingRecord.datingDate, t, i18n.resolvedLanguage)}</Descriptions.Item>
            <Descriptions.Item label={t('datingRecord.activities')}>
              <Space wrap>{viewingRecord.activities.map((activity) => <Tag key={activity} color="magenta">{activity}</Tag>)}</Space>
            </Descriptions.Item>
            <Descriptions.Item label={t('datingRecord.location')}>{viewingRecord.location || '-'}</Descriptions.Item>
            <Descriptions.Item label={t('datingRecord.note')}>{viewingRecord.note || '-'}</Descriptions.Item>
            {viewingRecord.dailyPostId && <Descriptions.Item label={t('daily.title')}>
              <LinkedPost id={viewingRecord.dailyPostId} spaceId={relationshipId} />
            </Descriptions.Item>}
            <Descriptions.Item label={t('datingRecord.createdAt')}>{formatDateTime(viewingRecord.createdAt, t, i18n.resolvedLanguage)}</Descriptions.Item>
            <Descriptions.Item label={t('datingRecord.updatedAt')}>{formatDateTime(viewingRecord.updatedAt, t, i18n.resolvedLanguage)}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </Space>
  );
}

function LinkedPost({ id, spaceId }: { id: number; spaceId: number }) {
  const { t } = useTranslation();
  const [post, setPost] = useState<DailyPost | null>();
  useEffect(() => {
    let live = true;
    getDailyPostDetail(id).then(({ data }) => {
      if (live) setPost(data.data.relationshipId === spaceId ? data.data : null);
    }).catch(() => { if (live) setPost(null); });
    return () => { live = false; };
  }, [id, spaceId]);
  if (!post || post.id !== id) return post === null ? t('review.gone') : null;
  return <><Link to={`/daily/${id}`}>{t('review.original')}</Link><PhotoGrid images={post.images} /></>;
}

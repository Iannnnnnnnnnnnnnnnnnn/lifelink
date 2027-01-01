import { PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Skeleton, Form, Input, message, Select, Typography, Upload } from 'antd';
import type { UploadFile, UploadProps } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { createDailyPost } from '../api/daily';
import { uploadFile, UploadFileResponse } from '../api/file';
import { useAuthStore } from '../store/authStore';
import { useRelationshipThemeStore } from '../store/relationshipThemeStore';
import type { RelationshipSummary } from '../api/relationship';

const DAILY_DRAFT_STORAGE_KEY = 'lifelink_draft_daily_post';

interface CreateDailyPostValues {
  content: string;
  mood?: string;
}

function getRelationshipIdFromSearch(searchParams: URLSearchParams) {
  const value = searchParams.get('relationshipId') || searchParams.get('spaceId');
  if (!value) {
    return undefined;
  }
  const id = Number(value);
  return Number.isFinite(id) ? id : undefined;
}

export function CreateDailyPost() {
  const { t } = useTranslation();
  const userId = useAuthStore((state) => state.user?.id);
  const { relationships, relationshipThemeLoaded, loadFailed, fetchRelationshipThemeStatus } = useRelationshipThemeStore();
  const [params, setParams] = useSearchParams();
  const current = useOutletContext<RelationshipSummary | undefined>();
  const spaceId = getRelationshipIdFromSearch(params) ?? current?.id;
  const spaces = relationships.filter((item) => item.status === 'ACTIVE');
  const space = spaces.find((item) => item.id === spaceId);

  if (loadFailed) return <Button onClick={fetchRelationshipThemeStatus}>{t('error.retry')}</Button>;
  if (!userId || !relationshipThemeLoaded) return <Skeleton active />;
  return (
    <div className="page-narrow">
      <Typography.Title level={2}>{t('daily.createTitle')}</Typography.Title>
      <Card>
        <Form.Item label={t('daily.relationship')} required>
          <Select value={space?.id} placeholder={t('daily.filterRelationship')}
            options={spaces.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={(value) => setParams({ relationshipId: String(value) }, { replace: true })} />
        </Form.Item>
        {space ? <Composer key={`${userId}:${space.id}`} space={space} userId={userId} />
          : <Alert type="info" message={t('daily.relationshipRequired')} />}
      </Card>
    </div>
  );
}

function readDraft(key: string) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    return { content: typeof data.content === 'string' ? data.content : '', mood: typeof data.mood === 'string' ? data.mood : '' };
  } catch {
    return {};
  }
}

function Composer({ space, userId }: { space: RelationshipSummary; userId: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const key = `${DAILY_DRAFT_STORAGE_KEY}:${userId}:${space.id}`;
  const [draft] = useState(() => readDraft(key));
  const [files, setFiles] = useState<UploadFile<UploadFileResponse>[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const busy = useRef(false);
  const active = useRef(true);
  const pending = files.some((file) => file.status !== 'done' || !file.response?.fileId);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    if (!unsaved && !files.length) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved, files.length]);

  const save = (_: unknown, values: CreateDailyPostValues) => {
    try {
      if (values.content || values.mood) localStorage.setItem(key, JSON.stringify(values));
      else localStorage.removeItem(key);
      setUnsaved(false);
    } catch {
      setUnsaved(true);
    }
  };

  const handleSubmit = async (values: CreateDailyPostValues) => {
    if (busy.current || pending || !active.current) return;
    busy.current = true;
    setSubmitting(true);
    try {
      await createDailyPost({ ...values, relationshipId: space.id, visibility: 'RELATIONSHIP',
        imageIds: files.map((file) => file.response!.fileId) });
      const stored = readDraft(key);
      if (stored.content === values.content && (stored.mood || '') === (values.mood || '')) {
        try { localStorage.removeItem(key); } catch { /* Storage may be disabled. */ }
      }
      if (active.current) {
        messageApi.success(t('daily.publishSuccess'));
        navigate(`/daily?relationshipId=${space.id}`);
      }
    } catch {
      busy.current = false;
      setSubmitting(false);
      messageApi.error(t('daily.publishFailed'));
    }
  };

  const send = async (file: UploadFile) => {
    if (!file.originFileObj) return;
    const patch = (changes: Partial<UploadFile>) => setFiles((current) =>
      current.map((item) => item.uid === file.uid ? { ...item, ...changes } : item));
    patch({ status: 'uploading' });
    try {
      const { data } = await uploadFile(file.originFileObj);
      patch({ status: 'done', response: data.data, url: data.data.url });
    } catch {
      patch({ status: 'error' });
    }
  };

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    fileList: files,
    multiple: true,
    maxCount: 9,
    accept: '.jpg,.jpeg,.png,.webp',
    beforeUpload: (file, batch) => {
      if (files.length + batch.indexOf(file) >= 9 || busy.current) return Upload.LIST_IGNORE;
      const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
      if (!isImage) {
        messageApi.error(t('daily.imageTypeLimit'));
        return Upload.LIST_IGNORE;
      }
      const isLt10M = file.size / 1024 / 1024 <= 10;
      if (!isLt10M) {
        messageApi.error(t('daily.imageSizeLimit'));
        return Upload.LIST_IGNORE;
      }
      const entry: UploadFile = { uid: file.uid, name: file.name, originFileObj: file, status: 'uploading' };
      setFiles((current) => [...current, entry]);
      void send(entry);
      return Upload.LIST_IGNORE;
    },
    onRemove: (file) => {
      setFiles((current) => current.filter((item) => item.uid !== file.uid));
      return true;
    },
  };

  return (
    <>
      {contextHolder}
      <Form layout="vertical" initialValues={draft} onFinish={handleSubmit} onValuesChange={save} disabled={submitting}>
          <Form.Item name="content" label={t('daily.content')} rules={[{ required: true, whitespace: true, message: t('daily.contentRequired') }]}>
            <Input.TextArea rows={6} placeholder={t('daily.content')} />
          </Form.Item>
          <Form.Item name="mood" label={t('daily.mood')}>
            <Input placeholder={t('daily.mood')} />
          </Form.Item>
          <Form.Item label={t('daily.uploadImages')} extra={t('daily.imageLimitHint')}>
            <Upload {...uploadProps}>
              {files.length >= 9 ? null : (
                <button type="button" style={{ border: 0, background: 'none' }}>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>{t('daily.uploadImages')}</div>
                </button>
              )}
            </Upload>
            {files.filter((f) => f.status === 'error').map((file) => (
              <Button key={file.uid} onClick={() => send(file)}>{t('error.retry')} · {file.name}</Button>
            ))}
          </Form.Item>
          {unsaved && <Alert type="warning" message={t('review.unsaved')} />}
          <Typography.Paragraph>{t('review.audience', { name: space.name })}</Typography.Paragraph>
          <Button type="primary" htmlType="submit" loading={submitting} disabled={pending || submitting}>
            {t('daily.create')}
          </Button>
      </Form>
    </>
  );
}

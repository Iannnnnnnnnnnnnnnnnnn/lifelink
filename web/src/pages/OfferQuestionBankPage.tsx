import { CloudUploadOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, Descriptions, Drawer, Empty, Form, Input, Modal, Pagination, Popconfirm, Row, Select, Space, Spin, Statistic, Table, Tag, Typography, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router-dom';
import {
  createOfferQuestion,
  deleteOfferQuestion,
  getOfferAccess,
  getOfferCategories,
  getOfferQuestionBanks,
  getOfferQuestions,
  getOfferStatistics,
  importOfferQuestions,
  OfferImportResult,
  OfferCategory,
  OfferDifficulty,
  OfferQuestion,
  OfferQuestionRequest,
  OfferQuestionType,
  OfferStatistics,
  previewOfferImport,
  updateOfferQuestion,
} from '../api/offer';
import { ErrorState } from '../components/common/ErrorState';
import { getPageErrorType, PageErrorType } from '../utils/error';

const DEFAULT_PAGE_SIZE = 20;
const IMPORT_EXAMPLE = `===QUESTION===

type: THEORY
bank: Java
category: Java集合
difficulty: MEDIUM
title: HashMap 为什么线程不安全？
source: GPT

===CONTENT===

HashMap 为什么线程不安全？

===ANSWER===

HashMap 本身没有提供线程同步机制。

\`\`\`java
ConcurrentHashMap<String, Object> map = new ConcurrentHashMap<>();
\`\`\`

===END===`;

export function OfferQuestionBankPage() {
  const { t } = useTranslation();
  const typeOptions: { value: OfferQuestionType; label: string }[] = [
    { value: 'THEORY', label: t('offer.theory') },
    { value: 'ALGORITHM', label: t('offer.algorithm') },
  ];

  const difficultyOptions: { value: OfferDifficulty; label: string }[] = [
    { value: 'EASY', label: t('offer.easy') },
    { value: 'MEDIUM', label: t('offer.medium') },
    { value: 'HARD', label: t('offer.hard') },
  ];
  const { relationshipId: relationshipIdParam } = useParams();
  const relationshipId = Number(relationshipIdParam);
  const [form] = Form.useForm<OfferQuestionRequest>();
  const [statistics, setStatistics] = useState<OfferStatistics>();
  const [banks, setBanks] = useState<{ id: number; name: string; code: string }[]>([]);
  const [categories, setCategories] = useState<OfferCategory[]>([]);
  const [questions, setQuestions] = useState<OfferQuestion[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<OfferQuestion>();
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState<PageErrorType | null>(null);
  const [bankId, setBankId] = useState<number>();
  const [type, setType] = useState<OfferQuestionType>('THEORY');
  const [categoryId, setCategoryId] = useState<number>();
  const [difficulty, setDifficulty] = useState<OfferDifficulty>();
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<OfferQuestion>();
  const [importOpen, setImportOpen] = useState(false);
  const [importContent, setImportContent] = useState('');
  const [importResult, setImportResult] = useState<OfferImportResult>();
  const [importing, setImporting] = useState(false);

  const filteredCategories = useMemo(
    () => categories.filter((item) => item.bankId === bankId && item.type === type),
    [bankId, categories, type],
  );

  const loadQuestions = async () => {
    const response = await getOfferQuestions({ bankId, type, categoryId, difficulty, keyword: keyword || undefined, page, size: DEFAULT_PAGE_SIZE });
    setQuestions(response.data.data.records);
    setTotal(response.data.data.total);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [accessResponse, banksResponse, categoriesResponse, statisticsResponse, questionsResponse] = await Promise.all([
        getOfferAccess(),
        getOfferQuestionBanks(),
        getOfferCategories(),
        getOfferStatistics(),
        getOfferQuestions({ bankId, type, categoryId, difficulty, keyword: keyword || undefined, page, size: DEFAULT_PAGE_SIZE }),
      ]);
      setCanManage(accessResponse.data.data.canManage);
      setBanks(banksResponse.data.data);
      setCategories(categoriesResponse.data.data);
      setStatistics(statisticsResponse.data.data);
      setQuestions(questionsResponse.data.data.records);
      setTotal(questionsResponse.data.data.total);
      setPageError(null);
    } catch (error) {
      setPageError(getPageErrorType(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (relationshipId === 1) {
      loadData();
    }
  }, [bankId, type, categoryId, difficulty, keyword, page]);

  useEffect(() => {
    setCategoryId(undefined);
    setPage(1);
  }, [bankId, type]);

  if (relationshipId !== 1) {
    return <Navigate to="/403" replace />;
  }

  const openEditor = (question?: OfferQuestion) => {
    setEditingQuestion(question);
    form.setFieldsValue(question || {
      bankId: bankId || banks[0]?.id,
      type,
      categoryId,
      difficulty: 'MEDIUM',
      title: '',
      content: '',
      answer: '',
      source: '',
      remark: '',
    });
    setEditorOpen(true);
  };

  const saveQuestion = async (values: OfferQuestionRequest) => {
    setSaving(true);
    try {
      if (editingQuestion) {
        await updateOfferQuestion(editingQuestion.id, values);
      } else {
        await createOfferQuestion(values);
      }
      message.success(editingQuestion ? t('offer.updated') : t('offer.added'));
      setEditorOpen(false);
      setPage(1);
      await Promise.all([loadQuestions(), getOfferStatistics().then((response) => setStatistics(response.data.data))]);
    } catch (error) {
      if (!(error as { __lifelinkHandled?: boolean }).__lifelinkHandled) {
        message.error((error as Error).message);
      }
    } finally {
      setSaving(false);
    }
  };

  const removeQuestion = async (id: number) => {
    await deleteOfferQuestion(id);
    message.success(t('offer.removed'));
    if (questions.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      await Promise.all([loadQuestions(), getOfferStatistics().then((response) => setStatistics(response.data.data))]);
    }
  };

  const previewImport = async () => {
    if (!importContent.trim()) {
      message.warning(t('offer.pasteFirst'));
      return;
    }
    setImporting(true);
    try {
      const response = await previewOfferImport(importContent);
      setImportResult(response.data.data);
    } finally {
      setImporting(false);
    }
  };

  const executeImport = async () => {
    if (!importContent.trim()) {
      return;
    }
    setImporting(true);
    try {
      const response = await importOfferQuestions(importContent);
      setImportResult(response.data.data);
      message.success(t('offer.success', { count: response.data.data.imported }));
      await loadData();
    } finally {
      setImporting(false);
    }
  };

  return (
    <Space direction="vertical" size={16} className="page-wide offer-page">
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{t('offer.title')}</Typography.Title>
          <Typography.Text type="secondary">{t('offer.intro')}</Typography.Text>
        </div>
        {canManage && <Space>
          <Button icon={<CloudUploadOutlined />} onClick={() => setImportOpen(true)}>{t('offer.batch')}</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor()}>{t('offer.add')}</Button>
        </Space>}
      </div>

      {pageError ? <ErrorState type={pageError} onRetry={loadData} /> : (
        <Spin spinning={loading}>
          <Row gutter={[16, 16]}>
            <Col xs={12} md={6}><Card><Statistic title={t('offer.total')} value={statistics?.total ?? 0} /></Card></Col>
            <Col xs={12} md={6}><Card><Statistic title={t('offer.theory')} value={statistics?.theory ?? 0} /></Card></Col>
            <Col xs={12} md={6}><Card><Statistic title={t('offer.algorithm')} value={statistics?.algorithm ?? 0} /></Card></Col>
            <Col xs={12} md={6}><Card><Statistic title={t('offer.categories')} value={statistics?.categories ?? 0} /></Card></Col>
          </Row>

          <Card>
            <Space wrap>
              <Select allowClear aria-label={t('offer.bank')} placeholder={t('offer.bank')} value={bankId} onChange={(value) => { setBankId(value); setPage(1); }} options={banks.map((item) => ({ value: item.id, label: item.name }))} />
              <Select aria-label={t('offer.type')} value={type} onChange={(value) => { setType(value); setPage(1); }} options={typeOptions} />
              <Select allowClear aria-label={t('offer.category')} placeholder={t('offer.category')} value={categoryId} onChange={(value) => { setCategoryId(value); setPage(1); }} options={filteredCategories.map((item) => ({ value: item.id, label: item.name }))} />
              <Select allowClear aria-label={t('offer.level')} placeholder={t('offer.level')} value={difficulty} onChange={(value) => { setDifficulty(value); setPage(1); }} options={difficultyOptions} />
              <Input allowClear prefix={<SearchOutlined />} placeholder={t('offer.search')} value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} />
            </Space>
          </Card>

          <Space direction="vertical" size={12} className="full-width">
            {questions.length === 0 ? <Empty description={t('offer.empty')} /> : questions.map((question) => {
              const category = categories.find((item) => item.id === question.categoryId);
              const bank = banks.find((item) => item.id === question.bankId);
              return <Card key={question.id} className="offer-question" hoverable onClick={() => setSelectedQuestion(question)}>
                <Space direction="vertical" size={8} className="full-width">
                  <Space wrap>
                    <Typography.Title level={4} className="no-margin"><button className="question-title" type="button" onClick={(e) => { e.stopPropagation(); setSelectedQuestion(question); }}>{question.title}</button></Typography.Title>
                    <Tag color={question.type === 'THEORY' ? 'blue' : 'purple'}>{question.type === 'THEORY' ? t('offer.theory') : t('offer.algorithm')}</Tag>
                    <Tag>{category?.name || t('offer.uncategorized')}</Tag>
                    <Tag color={question.difficulty === 'HARD' ? 'red' : question.difficulty === 'MEDIUM' ? 'orange' : 'green'}>{difficultyOptions.find((item) => item.value === question.difficulty)?.label}</Tag>
                  </Space>
                  <Typography.Paragraph ellipsis={{ rows: 2 }}>{question.content}</Typography.Paragraph>
                  <Space wrap className="full-width" style={{ justifyContent: 'space-between' }}>
                    <Typography.Text type="secondary">{bank?.name}{question.source ? ` · ${question.source}` : ''}</Typography.Text>
                    {canManage && <Space onClick={(event) => event.stopPropagation()}>
                      <Button type="link" icon={<EditOutlined />} onClick={() => openEditor(question)}>{t('common.edit')}</Button>
                      <Popconfirm title={t('offer.remove')} description={t('offer.confirm')} okButtonProps={{ danger: true }} onConfirm={() => removeQuestion(question.id)}>
                        <Button type="link" danger icon={<DeleteOutlined />}>{t('common.delete')}</Button>
                      </Popconfirm>
                    </Space>}
                  </Space>
                </Space>
              </Card>;
            })}
            {total > DEFAULT_PAGE_SIZE && <Pagination current={page} total={total} pageSize={DEFAULT_PAGE_SIZE} showSizeChanger={false} onChange={setPage} />}
          </Space>
        </Spin>
      )}

      <Drawer title={selectedQuestion?.title} open={Boolean(selectedQuestion)} onClose={() => setSelectedQuestion(undefined)} width={720}>
        {selectedQuestion && <Descriptions column={1} bordered size="small">
          <Descriptions.Item label={t('offer.type')}>{selectedQuestion.type === 'THEORY' ? t('offer.theory') : t('offer.algorithm')}</Descriptions.Item>
          <Descriptions.Item label={t('offer.level')}>{difficultyOptions.find((item) => item.value === selectedQuestion.difficulty)?.label}</Descriptions.Item>
          <Descriptions.Item label={t('offer.question')}><Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>{selectedQuestion.content}</Typography.Paragraph></Descriptions.Item>
          <Descriptions.Item label={t('offer.answer')}><Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>{selectedQuestion.answer}</Typography.Paragraph></Descriptions.Item>
          {selectedQuestion.source && <Descriptions.Item label={t('offer.source')}>{selectedQuestion.source}</Descriptions.Item>}
          {selectedQuestion.remark && <Descriptions.Item label={t('offer.note')}>{selectedQuestion.remark}</Descriptions.Item>}
        </Descriptions>}
      </Drawer>

      <Modal title={editingQuestion ? t('offer.edit') : t('offer.add')} open={editorOpen} width={760} confirmLoading={saving} okText={t('common.save')} cancelText={t('common.cancel')} onCancel={() => setEditorOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={saveQuestion} onValuesChange={(changed) => {
          if (changed.bankId || changed.type) {
            form.setFieldValue('categoryId', undefined);
          }
        }}>
          <Row gutter={12}>
            <Col span={8}><Form.Item label={t('offer.bank')} name="bankId" rules={[{ required: true, message: t('offer.selectBank') }]}><Select options={banks.map((item) => ({ value: item.id, label: item.name }))} /></Form.Item></Col>
            <Col span={8}><Form.Item label={t('offer.type')} name="type" rules={[{ required: true }]}><Select options={typeOptions} /></Form.Item></Col>
            <Col span={8}><Form.Item label={t('offer.level')} name="difficulty" rules={[{ required: true }]}><Select options={difficultyOptions} /></Form.Item></Col>
          </Row>
          <Form.Item noStyle shouldUpdate={(previous, current) => previous.bankId !== current.bankId || previous.type !== current.type}>
            {({ getFieldValue }) => <Form.Item label={t('offer.category')} name="categoryId" rules={[{ required: true, message: t('offer.selectCategory') }]}><Select options={categories.filter((item) => item.bankId === getFieldValue('bankId') && item.type === getFieldValue('type')).map((item) => ({ value: item.id, label: item.name }))} /></Form.Item>}
          </Form.Item>
          <Form.Item label={t('offer.heading')} name="title" rules={[{ required: true, whitespace: true, message: t('offer.enterTitle') }]}><Input maxLength={255} /></Form.Item>
          <Form.Item label={t('offer.content')} name="content" rules={[{ required: true, whitespace: true, message: t('offer.enterContent') }]}><Input.TextArea rows={5} /></Form.Item>
          <Form.Item label={t('offer.answer')} name="answer" rules={[{ required: true, whitespace: true, message: t('offer.enterAnswer') }]}><Input.TextArea rows={7} /></Form.Item>
          <Form.Item label={t('offer.source')} name="source"><Input maxLength={100} /></Form.Item>
          <Form.Item label={t('offer.note')} name="remark"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        </Form>
      </Modal>

      <Modal
        title={t('offer.batchTitle')}
        open={importOpen}
        width={960}
        footer={null}
        onCancel={() => setImportOpen(false)}
      >
        <Space direction="vertical" size={16} className="full-width">
          <Alert
            type="info"
            showIcon
            message={t('offer.rules')}
            description={t('offer.rulesHint')}
          />
          <Card size="small" title={t('offer.importText')} extra={<Button type="link" onClick={() => { setImportContent(IMPORT_EXAMPLE); setImportResult(undefined); }}>{t('offer.example')}</Button>}>
            <Input.TextArea rows={16} value={importContent} placeholder={t('offer.paste')} onChange={(event) => { setImportContent(event.target.value); setImportResult(undefined); }} />
            <Space wrap style={{ marginTop: 12 }}>
              <Button type="primary" loading={importing} onClick={previewImport}>{t('offer.preview')}</Button>
              <Button icon={<CloudUploadOutlined />} loading={importing} disabled={!importResult || importResult.valid === 0} onClick={executeImport}>{t('offer.submit')}</Button>
            </Space>
          </Card>
          {importResult && <Card size="small" title={t('offer.previewTitle')}>
            <Space wrap style={{ marginBottom: 12 }}>
              <Tag>{t('offer.count')} {importResult.total}</Tag>
              <Tag color="blue">{t('offer.valid')} {importResult.valid}</Tag>
              <Tag color="orange">{t('offer.duplicate')} {importResult.duplicate}</Tag>
              <Tag color="red">{t('offer.invalid')} {importResult.invalid}</Tag>
              {importResult.imported > 0 && <Tag color="green">{t('offer.saved')} {importResult.imported}</Tag>}
            </Space>
            <Table
              rowKey="index"
              scroll={{ x: 760 }}
              size="small"
              pagination={false}
              dataSource={importResult.questions}
              columns={[
                { title: '#', dataIndex: 'index', width: 56 },
                { title: t('offer.heading'), dataIndex: 'title', render: (value) => value || '—' },
                { title: t('offer.bank'), dataIndex: 'bank', width: 100 },
                { title: t('offer.category'), dataIndex: 'category', width: 130 },
                { title: t('offer.status'), dataIndex: 'status', width: 120, render: (status) => <Tag color={status === 'INVALID' ? 'red' : status === 'DUPLICATE' ? 'orange' : status === 'IMPORTED' ? 'green' : 'blue'}>{status === 'INVALID' ? t('offer.invalid') : status === 'DUPLICATE' ? t('offer.skipped') : status === 'IMPORTED' ? t('offer.imported') : t('offer.valid')}</Tag> },
                { title: t('offer.reason'), dataIndex: 'errors', render: (errors?: string[]) => errors?.join('；') || '—' },
              ]}
            />
          </Card>}
        </Space>
      </Modal>
    </Space>
  );
}

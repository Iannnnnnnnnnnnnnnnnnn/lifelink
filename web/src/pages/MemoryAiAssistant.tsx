import { DatabaseOutlined, ReloadOutlined, RobotOutlined, SendOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Avatar, Button, Card, Input, List, Space, Spin, Tag, Typography, message } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sourcePath } from '../api/spaceRecords';
import dayjs from 'dayjs';
import { Link, useParams } from 'react-router-dom';
import { askMemoryAssistant, buildMemoryKnowledgeBase, type MemoryReference, type MemoryStatus, getMemoryStatus } from '../api/memoryAi';

interface ChatMessage {
  id: number;
  question: string;
  answer: string;
  references: MemoryReference[];
}

export function MemoryAiAssistant() {
  const { relationshipId: relationshipIdParam } = useParams();
  const relationshipId = Number(relationshipIdParam);
  const { t } = useTranslation();
  const suggestions = ['tasks', 'posts', 'trip'].map((key) => t(`review.ai.${key}`));
  const [status, setStatus] = useState<MemoryStatus | null>();
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [asking, setAsking] = useState(false);
  const [building, setBuilding] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const checking = building || status?.building;
  const reload = () => setAttempt((n) => n + 1);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = () => getMemoryStatus(relationshipId).then(({ data }) => {
      if (!live) return;
      setStatus(data.data);
      if (data.data.building) timer = setTimeout(load, 3000);
    }).catch(() => { if (live) { setStatus(null); setMessages([]); } });
    void load();
    const refresh = () => {
      if (document.hidden) setMessages([]);
      else reload();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => { live = false; clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [relationshipId, attempt]);

  const handleBuild = async () => {
    if (checking || lock.current) return;
    lock.current = true;
    setMessages([]);
    setBuilding(true);
    setFailed(false);
    try {
      await buildMemoryKnowledgeBase(relationshipId);
      messageApi.success(t('review.ai.success'));
    } catch {
      setFailed(true);
    } finally {
      lock.current = false;
      setBuilding(false);
      reload();
    }
  };

  const handleAsk = async (value = question) => {
    const currentQuestion = value.trim();
    if (!currentQuestion || asking || checking || lock.current || !status) return;
    lock.current = true;
    setQuestion('');
    setAsking(true);
    try {
      const response = await askMemoryAssistant(relationshipId, currentQuestion);
      const result = response.data.data;
      if (!document.hidden) setMessages([{
        id: Date.now(),
        question: currentQuestion,
        answer: result.answer,
        references: result.references,
      }]);
    } catch {
      setQuestion(currentQuestion);
      setMessages([]);
      messageApi.error(t('common.failed'));
    } finally {
      lock.current = false;
      setAsking(false);
    }
  };

  return (
    <Space direction="vertical" size={16} className="page-wide memory-page">
      {contextHolder}
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>{t('menu.memoryAi')}</Typography.Title>
          <Typography.Text type="secondary">{t('review.ai.subtitle')}</Typography.Text>
        </div>
      </div>
      {status === undefined ? <Spin /> : status === null ?
        <Alert type="error" message={t('review.ai.statusError')} action={<Button onClick={reload}>{t('error.retry')}</Button>} /> :
        <Alert showIcon type={failed ? 'warning' : 'info'}
          message={checking ? t('review.ai.busy') : failed ? t('review.ai.failure') : !status.sourceCount
            ? t('review.ai.empty') : status.completedAt
              ? t('review.ai.ready', { total: status.sourceCount, count: status.availableCount,
                  date: dayjs(status.completedAt).format('YYYY-MM-DD HH:mm') }) : t('review.ai.start')}
          description={<Space direction="vertical">
            <span>{t('review.ai.hint')}</span>
            {!status.sourceCount && <Link to={`/daily/create?relationshipId=${relationshipId}`}>{t('dashboard.createDaily')}</Link>}
            {(!!status.sourceCount || checking) && <Button icon={<ReloadOutlined />} type={status.completedAt ? 'default' : 'primary'}
              disabled={asking} loading={checking} onClick={handleBuild}>
              {t(failed ? 'error.retry' : status.completedAt ? 'review.ai.update' : 'review.ai.build')}
            </Button>}
          </Space>} />}

      <Card className="memory-thread" aria-live="polite">
        {messages.length === 0 ? (
          <Space direction="vertical" size={16} className="full-width memory-welcome" align="center">
            <Avatar size={52} icon={<RobotOutlined />} />
            <Typography.Title level={4}>{t('review.ai.prompt')}</Typography.Title>
            <Space wrap>
              {suggestions.map((item) => <Button key={item} onClick={() => setQuestion(item)} disabled={asking}>{item}</Button>)}
            </Space>
          </Space>
        ) : (
          <List
            dataSource={messages}
            split={false}
            renderItem={(item) => (
              <List.Item key={item.id}>
                <Space direction="vertical" size={12} className="full-width">
                  <div className="memory-question"><Space align="start"><Avatar icon={<UserOutlined />} /><Typography.Text>{item.question}</Typography.Text></Space></div>
                  <div className="memory-answer">
                    <Space align="start" className="full-width">
                      <Avatar icon={<RobotOutlined />} />
                      <Space direction="vertical" size={10} className="full-width">
                        <Typography.Paragraph className="timeline-description">{item.answer}</Typography.Paragraph>
                        <div className="memory-sources">
                          {!!item.references.length && <Typography.Text type="secondary">{t('review.ai.refs')}</Typography.Text>}
                          <List size="small" dataSource={item.references} renderItem={(reference) => (
                            <List.Item>
                              <Link to={sourcePath(relationshipId, reference.sourceType, reference.sourceId, reference.date, reference.parentId)!}>
                                <Tag icon={<DatabaseOutlined />}>{t(`review.sources.${reference.sourceType}`)}</Tag>
                                {reference.date} · {reference.content}
                              </Link>
                            </List.Item>
                          )} />
                        </div>
                      </Space>
                    </Space>
                  </div>
                </Space>
              </List.Item>
            )}
          />
        )}
        {asking && <Spin className="full-width" />}
      </Card>

      <Card className="memory-composer">
        <Input.TextArea aria-label={t('review.ai.prompt')} variant="borderless" value={question} autoSize={{ minRows: 2, maxRows: 7 }} maxLength={1000} disabled={asking} placeholder={t('review.ai.prompt')}
          onChange={(event) => setQuestion(event.target.value)}
          onPressEnter={(event) => {
            if (!event.nativeEvent.isComposing && event.keyCode !== 229 && !event.shiftKey) {
              event.preventDefault();
              handleAsk();
            }
          }} />
        <div className="memory-input">
          <span>{question.length} / 1000</span>
          <Button type="primary" icon={<SendOutlined />} disabled={!question.trim() || checking || !status} loading={asking} onClick={() => handleAsk()}>{t('review.ai.send')}</Button>
        </div>
      </Card>
    </Space>
  );
}

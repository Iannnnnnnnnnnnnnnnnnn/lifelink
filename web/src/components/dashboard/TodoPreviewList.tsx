import { Checkbox, List, Skeleton, Space, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { SpaceTodo } from '../../api/spaceTodo';
import { formatDateTime } from '../../utils/date';
import { getTodoPriorityColor, getTodoPriorityLabel } from '../../utils/display';
import { EmptyState } from '../decorations/EmptyState';

interface TodoPreviewListProps {
  items: Array<SpaceTodo & { relationshipName?: string }>;
  loading: boolean;
  togglingIds: number[];
  onCreate: () => void;
  onToggle: (todo: SpaceTodo & { relationshipName?: string }) => void;
}

export function TodoPreviewList({ items, loading, togglingIds, onToggle, onCreate }: TodoPreviewListProps) {
  const { t, i18n } = useTranslation();

  if (loading) {
    return <Skeleton active paragraph={{ rows: 4 }} />;
  }

  if (items.length === 0) {
    return <EmptyState description={<span>{t('dashboard.noTodos')} · <button className="empty-link" type="button" onClick={onCreate}>{t('calendar.addTodo')}</button></span>} />;
  }

  return (
    <List
      className="dashboard-list dashboard-todos"
      dataSource={items.slice(0, 5)}
      renderItem={(todo) => (
        <List.Item className="dashboard-list-item" data-done={todo.status === 'DONE'}>
          <List.Item.Meta
            avatar={<Checkbox aria-label={todo.title} checked={todo.status === 'DONE'} disabled={todo.status === 'DONE' || togglingIds.includes(todo.id)} onChange={() => onToggle(todo)} />}
            title={
              <Space wrap>
                <Typography.Text strong>{todo.title}</Typography.Text>
                <Tag color={getTodoPriorityColor(todo.priority)}>{getTodoPriorityLabel(t, todo.priority)}</Tag>
              </Space>
            }
            description={todo.dueTime && [t('common.due'), formatDateTime(todo.dueTime, t, i18n.resolvedLanguage)].join(' · ')}
          />
        </List.Item>
      )}
    />
  );
}

import { SpaceMemories } from '../components/SpaceMemories';
import { MonthReview } from '../components/MonthReview';
import dayjs from 'dayjs';
import { MoreOutlined, ReloadOutlined, ShareAltOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Avatar, Button, Card, Descriptions, Dropdown, Empty, Input, message, Modal, Popconfirm, Space, Table, Tabs, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildSpaceNavSections } from '../components/navigation/navConfig';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  createRelationshipInvite,
  CreateInviteResponse,
  dissolveRelationship,
  getRelationshipDetail,
  getRelationshipMembers,
  leaveRelationship,
  removeRelationshipMember,
  RelationshipDetail as RelationshipDetailType,
  RelationshipMember,
  transferRelationshipOwner,
  updateMemberRole,
  updateMyRelationshipNickname,
} from '../api/relationship';
import { ErrorState } from '../components/common/ErrorState';
import { PageLoading } from '../components/common/PageLoading';
import { useAuthStore } from '../store/authStore';
import { useRelationshipThemeStore } from '../store/relationshipThemeStore';
import { formatDateTime } from '../utils/date';
import { getRelationshipTypeLabel, getRoleColor, getRoleLabel, getStatusLabel } from '../utils/display';
import { getPageErrorType, PageErrorType } from '../utils/error';

export function RelationshipDetail() {
  const { t, i18n } = useTranslation();
  const params = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const relationshipId = Number(params.id);
  const user = useAuthStore((state) => state.user);
  const fetchRelationshipThemeStatus = useRelationshipThemeStore((state) => state.fetchRelationshipThemeStatus);
  const [detail, setDetail] = useState<RelationshipDetailType | null>(null);
  const [members, setMembers] = useState<RelationshipMember[]>([]);
  const [invite, setInvite] = useState<CreateInviteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState<PageErrorType | null>(null);
  const [nicknameModalOpen, setNicknameModalOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [revision, setRevision] = useState(0);
  const [modal, dialogs] = Modal.useModal();
  const [actionLoading, setActionLoading] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const canCreateInvite = detail?.currentUserRole === 'OWNER' || detail?.currentUserRole === 'ADMIN';
  const isOwner = detail?.currentUserRole === 'OWNER';
  const activeTab = searchParams.get('tab') === 'members' ? 'members' : 'overview';

  const loadDetail = async () => {
    setLoading(true);
    try {
      const [detailResponse, membersResponse] = await Promise.all([
        getRelationshipDetail(relationshipId),
        getRelationshipMembers(relationshipId),
      ]);
      setRevision((value) => value + 1);
      setDetail(detailResponse.data.data);
      setMembers(membersResponse.data.data);
      setPageError(null);
    } catch (error) {
      setPageError(getPageErrorType(error));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvite = async () => {
    try {
      const response = await createRelationshipInvite(relationshipId);
      setInvite(response.data.data);
      messageApi.success(t('relationship.inviteCreated'));
    } catch (error) {
      messageApi.error(t('relationship.inviteCreateFailed'));
    }
  };

  const refreshAfterMemberChange = async () => {
    await Promise.all([
      loadDetail(),
      fetchRelationshipThemeStatus().catch(() => undefined),
    ]);
  };

  const handleUpdateNickname = async () => {
    setActionLoading(true);
    try {
      await updateMyRelationshipNickname(relationshipId, { nickname });
      messageApi.success(t('member.updateSuccess'));
      setNicknameModalOpen(false);
      await refreshAfterMemberChange();
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    setActionLoading(true);
    try {
      await leaveRelationship(relationshipId);
      await fetchRelationshipThemeStatus().catch(() => undefined);
      messageApi.success(t('member.leaveSuccess'));
      navigate('/relationships');
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDissolve = async () => {
    setActionLoading(true);
    try {
      await dissolveRelationship(relationshipId);
      await fetchRelationshipThemeStatus().catch(() => undefined);
      messageApi.success(t('member.dissolveSuccess'));
      navigate('/relationships');
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRoleChange = async (member: RelationshipMember, role: 'ADMIN' | 'MEMBER') => {
    setActionLoading(true);
    try {
      await updateMemberRole(relationshipId, member.userId, { role });
      messageApi.success(t('member.updateSuccess'));
      await refreshAfterMemberChange();
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async (member: RelationshipMember) => {
    setActionLoading(true);
    try {
      await removeRelationshipMember(relationshipId, member.userId);
      messageApi.success(t('member.removeSuccess'));
      await refreshAfterMemberChange();
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransferOwner = async (member: RelationshipMember) => {
    setActionLoading(true);
    try {
      await transferRelationshipOwner(relationshipId, member.userId);
      messageApi.success(t('member.transferSuccess'));
      await refreshAfterMemberChange();
    } catch (error) {
      messageApi.error(t('common.failed'));
    } finally {
      setActionLoading(false);
    }
  };

  const openNicknameModal = () => {
    const currentMember = members.find((item) => item.userId === user?.id);
    setNickname(currentMember?.nickname || '');
    setNicknameModalOpen(true);
  };

  useEffect(() => {
    if (relationshipId) {
      loadDetail();
    }
  }, [relationshipId]);

  const renderRole = (role: string) => {
    return <Tag color={getRoleColor(role)}>{getRoleLabel(t, role)}</Tag>;
  };

  const actions = (member: RelationshipMember) => {
    if (member.userId === user?.id) return <Button onClick={openNicknameModal}>{t('member.editNickname')}</Button>;
    if (!isOwner || member.role === 'OWNER') return null;
    const admin = member.role === 'ADMIN';
    return <Dropdown trigger={['click']} menu={{ items: [
      { key: 'role', label: t(admin ? 'member.removeAdmin' : 'member.setAdmin'),
        onClick: () => handleRoleChange(member, admin ? 'MEMBER' : 'ADMIN') },
      { key: 'owner', label: t('member.transferOwner'), onClick: () => modal.confirm({
        title: t('member.confirmTransfer'), content: member.username, onOk: () => handleTransferOwner(member),
      }) },
      { key: 'remove', danger: true, label: t('member.removeMember'), onClick: () => modal.confirm({
        title: t('member.confirmRemove'), content: member.username, onOk: () => handleRemoveMember(member),
      }) },
    ] }}>
      <Button loading={actionLoading} icon={<MoreOutlined />} aria-label={t('menu.more')} />
    </Dropdown>;
  };

  const columns: ColumnsType<RelationshipMember> = [
    { title: t('relationship.user'), render: (_, member) => <Space>
      <Avatar src={member.avatarUrl} icon={<UserOutlined />} />{member.username}</Space> },
    { title: t('member.nickname'), dataIndex: 'nickname', render: (value) => value || '-' },
    { title: t('member.role'), dataIndex: 'role', render: renderRole },
    { title: t('relationship.joinedAt'), dataIndex: 'joinedAt', render: (value) => formatDateTime(value, t, i18n.resolvedLanguage) },
    { title: t('common.edit'), render: (_, member) => actions(member) },
  ];

  if (loading && !detail) {
    return (
      <Space direction="vertical" size={16} className="page-wide">
        {contextHolder}
        <PageLoading />
      </Space>
    );
  }

  if (pageError) {
    return (
      <Space direction="vertical" size={16} className="page-wide">
        {contextHolder}
        <ErrorState type={pageError} onRetry={loadDetail} />
      </Space>
    );
  }

  return (
    <Space direction="vertical" size={16} className="page-wide">
      {contextHolder}
      {dialogs}
      <div className="space-identity">
        <div className="space-title">
          <Typography.Title level={2}>{detail?.name || t('relationship.detail')}</Typography.Title>
          <Button type="text" icon={<ReloadOutlined />} aria-label={t('common.refresh')} onClick={loadDetail} loading={loading} />
        </div>
        <div className="identity-row">
          <Space wrap>
            <Avatar.Group max={{ count: 5 }}>
              {members.map((member) => <Avatar key={member.userId} src={member.avatarUrl}
                aria-label={member.nickname || member.username}>{(member.nickname || member.username)?.[0]}</Avatar>)}
            </Avatar.Group>
            {detail?.createdAt && dayjs(detail.createdAt).isValid() && <span>{t('review.age', {
              count: dayjs().startOf('day').diff(dayjs(detail.createdAt).startOf('day'), 'day') + 1,
            })}</span>}
          </Space>
          <Space wrap>
            {activeTab === 'overview' && <>
              <Button type="primary" onClick={() => navigate(`/daily/create?relationshipId=${relationshipId}`)}>{t('dashboard.createDaily')}</Button>
              {detail?.type === 'COUPLE' && <Button onClick={() => navigate(`/relationships/${relationshipId}/dating-records?create=1`)}>{t('review.date')}</Button>}
            </>}
            {canCreateInvite && <Button icon={<ShareAltOutlined />} onClick={handleCreateInvite}>{t('relationship.inviteCode')}</Button>}
          </Space>
        </div>
      </div>

      {invite && (
        <Alert
          type="success"
          showIcon
          message={`${t('relationship.inviteCode')}: ${invite.inviteCode}`}
          description={`${t('relationship.expiresAt')}: ${formatDateTime(invite.expireAt, t, i18n.resolvedLanguage)}`}
        />
      )}

      <Tabs
        className="content-tabs"
        activeKey={activeTab}
        onChange={(key) => {
          if (key === 'members') {
            setSearchParams({ tab: 'members' });
          } else {
            setSearchParams({});
          }
        }}
        items={[
          {
            key: 'overview',
            label: t('relationship.overview'),
            children: (
              <Space direction="vertical" size={16} className="page-wide">
                {detail && <SpaceMemories key={revision} space={relationshipId} />}
                <Space wrap>
                  <MonthReview space={relationshipId} />
                  <Link to={`/relationships/${relationshipId}/timeline?view=photos`}>{t('review.photos')}</Link>
                </Space>
                <details className="space-tools"><summary>{t('review.tools')}</summary>
                {detail && buildSpaceNavSections(t, location, detail).map((section) => (
                  <Card key={section.key} className="space-directory" title={section.label}>
                    <div className="space-directory-links">
                      {section.items.map((item) => (
                        <Link to={item.to} key={item.key}>
                          {item.icon}
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </Card>
                ))}
                </details>
                <details className="space-tools"><summary>{t('relationship.relationshipInfo')}</summary>
                {detail?.description && <p>{detail.description}</p>
                }
                <Card loading={loading}>
                  <Descriptions bordered column={1}>
                    <Descriptions.Item label={t('relationship.name')}>{detail?.name || '-'}</Descriptions.Item>
                    <Descriptions.Item label={t('relationship.type')}>{getRelationshipTypeLabel(t, detail?.type)}</Descriptions.Item>
                    <Descriptions.Item label={t('relationship.yourRole')}>{getRoleLabel(t, detail?.currentUserRole)}</Descriptions.Item>
                    <Descriptions.Item label={t('relationship.status')}>{getStatusLabel(t, detail?.status)}</Descriptions.Item>
                    <Descriptions.Item label={t('relationship.createdAt')}>{formatDateTime(detail?.createdAt, t, i18n.resolvedLanguage)}</Descriptions.Item>
                  </Descriptions>
                </Card>
                </details>
              </Space>
            ),
          },
          {
            key: 'members',
            label: t('member.title'),
            children: (
              <div className="member-area">
                <Table className="member-table" rowKey="userId" columns={columns} dataSource={members}
                  pagination={false} loading={loading} locale={{ emptyText: <Empty description={t('relationship.noMembers')} /> }} />
                <div className="member-cards">
                  {members.map((member) => <Card key={member.userId} size="small">
                    <Space wrap>
                      <Avatar src={member.avatarUrl}>{member.username?.[0]}</Avatar>
                      <strong>{member.nickname || member.username}</strong>{renderRole(member.role)}
                    </Space>
                    <p>{member.username} · {formatDateTime(member.joinedAt, t, i18n.resolvedLanguage)}</p>
                    {actions(member)}
                  </Card>)}
                </div>
                <div className="exit-area">
                  <Space wrap>
                    <Popconfirm title={t('member.confirmLeave')} onConfirm={handleLeave}>
                      <Button danger loading={actionLoading}>
                        {t('member.leaveSpace')}
                      </Button>
                    </Popconfirm>
                    {isOwner && (
                      <Popconfirm title={t('member.confirmDissolve')} onConfirm={handleDissolve}>
                        <Button danger loading={actionLoading}>
                          {t('member.dissolveSpace')}
                        </Button>
                      </Popconfirm>
                    )}
                  </Space>
                </div>
              </div>
            ),
          },
        ]}
      />
      <Modal
        title={t('member.editNickname')}
        open={nicknameModalOpen}
        confirmLoading={actionLoading}
        onOk={handleUpdateNickname}
        onCancel={() => setNicknameModalOpen(false)}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
      >
        <Input
          value={nickname}
          maxLength={50}
          showCount
          placeholder={t('member.nickname')}
          onChange={(event) => setNickname(event.target.value)}
        />
      </Modal>
    </Space>
  );
}

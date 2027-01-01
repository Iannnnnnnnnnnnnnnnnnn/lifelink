export function formatDateTime(value?: string) {
  if (!value) return '';
  return value.replace('T', ' ').slice(0, 16);
}

export function truncate(text?: string, max = 48) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

export function getAnniversaryDisplayText(item: { title: string; displayType?: string; dayCount?: number }) {
  if (item.displayType === 'TODAY') return `今天是 ${item.title}`;
  if (item.displayType === 'PASSED') return `${item.title} 已经 ${item.dayCount || 0} 天`;
  return `距离 ${item.title} 还有 ${item.dayCount || 0} 天`;
}

const labels: Record<string, string> = {
  HIGH: '高优先级', NORMAL: '普通', LOW: '低优先级',
  OWNER: '创建者', ADMIN: '管理员', MEMBER: '成员',
  COUPLE: '恋人', FAMILY: '家人', FRIEND: '朋友', ROOMMATE: '室友', CUSTOM: '自定义', TEAM: '团队', OTHER: '其他',
  HAPPY: '开心', CALM: '平静', MISS: '想念', SAD: '难过', EXCITED: '兴奋'
};

export function displayLabel(value = '') {
  return labels[value] || value;
}

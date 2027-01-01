import {
  BookOutlined,
  FieldTimeOutlined,
  WalletOutlined,
  StarOutlined,
  BulbOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  GiftOutlined,
  HeartOutlined,
  HomeOutlined,
  ReadOutlined,
  RobotOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import type { TFunction } from 'i18next';
import type { Location } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { RelationshipSummary } from '../../api/relationship';

export interface PrimaryNavItem {
  key: string;
  label: string;
  icon: ReactNode;
  to: string;
  active: boolean;
}

export interface PrimaryNavSection {
  key: string;
  label: string;
  items: PrimaryNavItem[];
}

interface BuildPrimaryNavParams {
  t: TFunction;
  location: Location;
  currentRelationship?: RelationshipSummary;
  philosophyEnabled: boolean;
}

export function getRouteRelationshipId(pathname: string, search = '') {
  const match = pathname.match(/^\/relationships\/(\d+)/);
  if (match) {
    return Number(match[1]);
  }
  const searchParams = new URLSearchParams(search);
  const spaceId = searchParams.get('spaceId') || searchParams.get('relationshipId');
  return spaceId ? Number(spaceId) : undefined;
}

function isRelationshipChild(pathname: string, child: string) {
  return new RegExp(`^/relationships/\\d+/${child}(?:/|$)`).test(pathname);
}

function isSpaceFinance(location: Location) {
  const searchParams = new URLSearchParams(location.search);
  return isRelationshipChild(location.pathname, 'finance')
    || (location.pathname.startsWith('/finance') && (searchParams.get('scope') === 'space' || searchParams.has('spaceId') || searchParams.has('relationshipId')));
}

export function buildSpaceNavSections(t: TFunction, location: Location, currentRelationship: RelationshipSummary) {
  const { pathname } = location;
  const { id } = currentRelationship;
  const base = '/relationships/' + id;
  const groups: PrimaryNavSection[] = [];
  const spaceItem = (child: string, label: string, icon: ReactNode, alsoActive = false): PrimaryNavItem => ({
    key: 'space-' + child, label, icon, to: base + '/' + child, active: alsoActive || isRelationshipChild(pathname, child),
  });
  groups.push({
    key: 'memories',
    label: t('menu.memories'),
    items: [
      { key: 'daily', label: t('menu.daily'), icon: <ReadOutlined />, to: '/daily?relationshipId=' + id, active: pathname.startsWith('/daily') },
      spaceItem('activities', t('menu.spaceActivities'), <ThunderboltOutlined />, pathname === '/activities'),
      spaceItem('timeline', t('menu.spaceTimeline'), <ClockCircleOutlined />),
      spaceItem('anniversaries', t('menu.spaceAnniversaries'), <StarOutlined />, pathname.startsWith('/anniversaries')),
      spaceItem('dating-records', t('menu.spaceDatingRecords'), <HeartOutlined />),
      spaceItem('memory-ai', t('menu.memoryAi'), <RobotOutlined />),
    ],
  });
  const together: PrimaryNavItem[] = [
    spaceItem('todos', t('menu.spaceTodos'), <CheckSquareOutlined />),
    spaceItem('calendar', t('menu.spaceCalendar'), <CalendarOutlined />),
    {
      key: 'space-finance', label: t('menu.spaceFinance'), icon: <DollarOutlined />,
      to: '/finance?scope=space&spaceId=' + id, active: isSpaceFinance(location),
    },
  ];
  if (currentRelationship.type === 'COUPLE') {
    together.push(spaceItem('cycle-care', t('menu.cycleCare'), <FieldTimeOutlined />, pathname.startsWith('/cycle-care')));
  }
  if (id === 1) {
    together.push(spaceItem('offer', t('menu.offer'), <BookOutlined />));
  }
  groups.push({ key: 'together', label: t('menu.spaceTools'), items: together });
  return groups;
}

export function buildPrimaryNavSections({
  t,
  location,
  currentRelationship,
  philosophyEnabled,
}: BuildPrimaryNavParams): PrimaryNavSection[] {
  const pathname = location.pathname;
  const id = currentRelationship?.id;
  const base = '/relationships/' + id;
  const overview: PrimaryNavItem[] = [
    { key: 'home', label: t('menu.home'), icon: <HomeOutlined />, to: '/', active: pathname === '/' },
    {
      key: 'spaces', label: t('menu.spaceList'), icon: <TeamOutlined />, to: '/relationships',
      active: ['/relationships', '/relationships/create', '/relationships/join'].includes(pathname),
    },
  ];
  const groups: PrimaryNavSection[] = [{ key: 'overview', label: t('menu.groupOverview'), items: overview }];

  if (currentRelationship) {
    overview.push({ key: 'space-current', label: t('menu.overview'), icon: <BookOutlined />, to: base, active: pathname === base });
    groups.push(...buildSpaceNavSections(t, location, currentRelationship));
  }

  const personal: PrimaryNavItem[] = [
    {
      key: 'focus-rewards', label: t('menu.focusRewards'), icon: <GiftOutlined />, to: '/focus',
      active: pathname.startsWith('/focus') || pathname.startsWith('/rewards'),
    },
    {
      key: 'finance', label: t('menu.finance'), icon: <WalletOutlined />, to: '/finance',
      active: pathname.startsWith('/finance') && !isSpaceFinance(location),
    },
  ];
  if (philosophyEnabled) {
    personal.push({
      key: 'philosophy', label: t('menu.philosophy'), icon: <BulbOutlined />,
      to: '/philosophy', active: pathname.startsWith('/philosophy'),
    });
  }
  groups.push({ key: 'personal', label: t('menu.groupPersonalTools'), items: personal });
  return groups;
}

export function getPageContext(t: TFunction, location: Location) {
  const pathname = location.pathname;
  const searchParams = new URLSearchParams(location.search);
  const isSpaceFinancePage = pathname.startsWith('/finance') && (searchParams.get('scope') === 'space' || searchParams.has('spaceId') || searchParams.has('relationshipId'));

  if (pathname === '/') return { title: t('dashboard.title'), crumbs: [t('menu.home')] };
  if (pathname.startsWith('/search')) return { title: t('search.title'), crumbs: [t('menu.search')] };
  if (pathname === '/relationships') return { title: t('menu.relationships'), crumbs: [t('menu.groupRelationships'), t('menu.spaceList')] };
  if (pathname === '/relationships/create') return { title: t('relationship.create'), crumbs: [t('menu.groupRelationships'), t('relationship.create')] };
  if (pathname === '/relationships/join') return { title: t('relationship.join'), crumbs: [t('menu.groupRelationships'), t('relationship.join')] };
  if (isRelationshipChild(pathname, 'todos')) return { title: t('todo.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceTodos')] };
  if (isRelationshipChild(pathname, 'activities')) return { title: t('activity.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceActivities')] };
  if (isRelationshipChild(pathname, 'timeline')) return { title: t('timeline.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceTimeline')] };
  if (isRelationshipChild(pathname, 'memory-ai')) return { title: t('menu.memoryAi'), crumbs: [t('menu.groupRelationships'), t('menu.memoryAi')] };
  if (isRelationshipChild(pathname, 'offer')) return { title: t('menu.offer'), crumbs: [t('menu.groupRelationships'), t('menu.offer')] };
  if (isRelationshipChild(pathname, 'calendar')) return { title: t('calendar.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceCalendar')] };
  if (isRelationshipChild(pathname, 'anniversaries')) return { title: t('anniversary.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceAnniversaries')] };
  if (isRelationshipChild(pathname, 'dating-records')) return { title: t('datingRecord.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceDatingRecords')] };
  if (isRelationshipChild(pathname, 'cycle-care') || pathname.startsWith('/cycle-care')) return { title: t('cycle.title'), crumbs: [t('menu.groupRelationships'), t('menu.cycleCare')] };
  if (/^\/relationships\/\d+/.test(pathname)) return { title: t('relationship.detail'), crumbs: [t('menu.groupRelationships'), t('menu.currentSpace')] };
  if (pathname.startsWith('/daily')) return { title: t('daily.title'), crumbs: [t('menu.groupRelationships'), t('menu.daily')] };
  if (pathname.startsWith('/activities')) return { title: t('activity.allActivities'), crumbs: [t('menu.groupRelationships'), t('menu.spaceActivities')] };
  if (pathname.startsWith('/anniversaries')) return { title: t('anniversary.title'), crumbs: [t('menu.groupRelationships'), t('menu.spaceAnniversaries')] };
  if (pathname.startsWith('/finance')) return { title: isSpaceFinancePage ? t('finance.spaceLedger') : t('finance.personalLedger'), crumbs: [t('menu.finance')] };
  if (pathname.startsWith('/focus') || pathname.startsWith('/focus-timer') || pathname.startsWith('/rewards')) return { title: t('focusRewards.title'), crumbs: [t('menu.groupPersonalTools'), t('menu.focusRewards')] };
  if (pathname.startsWith('/philosophy')) return { title: t('philosophy.title'), crumbs: [t('menu.groupPersonalTools'), t('menu.philosophy')] };
  if (pathname.startsWith('/profile')) return { title: location.hash === '#settings' ? t('menu.settings') : t('profile.title'), crumbs: [t('menu.groupAccount')] };
  if (pathname.startsWith('/403')) return { title: t('error.forbiddenTitle'), crumbs: [t('error.forbiddenTitle')] };
  if (pathname.startsWith('/404')) return { title: t('error.notFoundTitle'), crumbs: [t('error.notFoundTitle')] };
  return { title: t('app.name'), crumbs: [t('app.name')] };
}

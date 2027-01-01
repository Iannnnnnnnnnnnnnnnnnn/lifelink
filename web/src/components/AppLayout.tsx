import {
  BellOutlined, DownOutlined, LogoutOutlined, MenuFoldOutlined, MenuOutlined, MenuUnfoldOutlined,
  SearchOutlined, SettingOutlined, TeamOutlined, UserOutlined,
} from '@ant-design/icons';
import { Avatar, Badge, Button, Drawer, Dropdown, Grid, Input, Select, Tooltip } from 'antd';
import type { InputRef, MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BrandMark, Wordmark } from './Scene';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SiteFooter } from './SiteFooter';
import { BackgroundLayer } from './background/BackgroundLayer';
import { PageLoading } from './common/PageLoading';
import { NotificationDrawer } from './notifications/NotificationDrawer';
import { useAuthStore } from '../store/authStore';
import { useBackgroundStore } from '../store/backgroundStore';
import { useRelationshipThemeStore } from '../store/relationshipThemeStore';
import { getAvatarInitial } from '../utils/avatar';
import type { RelationshipSummary } from '../api/relationship';
import { getNotificationUnreadCount } from '../api/notification';
import { buildPrimaryNavSections, getPageContext, getRouteRelationshipId } from './navigation/navConfig';

const { useBreakpoint } = Grid;
const SIDEBAR_COLLAPSED_STORAGE_KEY = 'lifelink_sidebar_collapsed';

function getCreatedAtTime(item: RelationshipSummary) {
  const time = new Date(item.createdAt).getTime();
  return Number.isFinite(time) ? time : Number.MAX_SAFE_INTEGER;
}

function sortRelationshipsByCreatedAt(items: RelationshipSummary[]) {
  return [...items].sort((a, b) => {
    const timeDiff = getCreatedAtTime(a) - getCreatedAtTime(b);
    return timeDiff || a.id - b.id;
  });
}

function hasRelationship(items: RelationshipSummary[], id?: number) {
  return Boolean(id && items.some((item) => item.id === id));
}

function buildScopedPathForSelectedSpace(location: ReturnType<typeof useLocation>, relationshipId: number) {
  const { pathname, search, hash } = location;
  const searchParams = new URLSearchParams(search);
  const relationshipPath = pathname.match(/^\/relationships\/\d+/);

  if (relationshipPath) {
    for (const key of ['todoId', 'recordId', 'planId', 'author', 'postId', 'page']) searchParams.delete(key);
    return `${pathname.replace(/^\/relationships\/\d+/, `/relationships/${relationshipId}`)}${searchParams.size ? '?' + searchParams : ''}${hash}`;
  }

  if (pathname === '/activities') {
    return `/relationships/${relationshipId}/activities`;
  }

  if (pathname === '/anniversaries') {
    return `/relationships/${relationshipId}/anniversaries`;
  }

  if (pathname === '/cycle-care') {
    return `/relationships/${relationshipId}/cycle-care`;
  }

  if (pathname === '/daily' || pathname === '/daily/create' || pathname === '/anniversaries/create') {
    searchParams.set('relationshipId', String(relationshipId));
    searchParams.delete('spaceId');
    return `${pathname}?${searchParams.toString()}${hash}`;
  }

  if (
    pathname.startsWith('/finance')
    && (searchParams.get('scope') === 'space' || searchParams.has('spaceId') || searchParams.has('relationshipId'))
  ) {
    ['transactionId', 'accountBookId', 'page'].forEach((key) => searchParams.delete(key));
    searchParams.set('scope', 'space');
    searchParams.set('spaceId', String(relationshipId));
    searchParams.delete('relationshipId');
    return `${pathname}?${searchParams.toString()}${hash}`;
  }

  return null;
}

export function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser);
  const fetchBackgroundSetting = useBackgroundStore((state) => state.fetchSetting);
  const { relationships: items, fetchRelationshipThemeStatus } = useRelationshipThemeStore();
  const relationships = useMemo(() => sortRelationshipsByCreatedAt(items), [items]);
  const searchInput = useRef<InputRef>(null);
  const content = useRef<HTMLDivElement>(null);
  const [hiddenGroups, setHiddenGroups] = useState<string[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [selectedRelationshipId, setSelectedRelationshipId] = useState<number>();
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const compact = sidebarCollapsed && !isMobile;
  const routeRelationshipId = getRouteRelationshipId(location.pathname, location.search);
  const currentRelationship = relationships.find((item) => item.id === routeRelationshipId)
    ?? relationships.find((item) => item.id === selectedRelationshipId)
    ?? relationships[0];
  const currentRelationshipId = currentRelationship?.id;
  // Remount space-bound views so a late response or an open dialog cannot cross spaces.
  const viewKey = location.pathname.startsWith('/finance') ? routeRelationshipId ?? 'personal' : location.pathname === '/daily'
    ? routeRelationshipId ?? 'all'
    : location.pathname.match(/^\/relationships\/\d+/)?.[0];
  const pageContext = getPageContext(t, location);
  const navSections = buildPrimaryNavSections({
    t, location, currentRelationship,
    philosophyEnabled: Boolean(user?.features?.philosophyEnabled),
  });

  const handleGlobalSearch = (value: string) => {
    const keyword = value.trim();
    if (!keyword) {
      return;
    }
    setSearchKeyword('');
    navigate(`/search?keyword=${encodeURIComponent(keyword)}`);
  };

  const handleSpaceChange = (value?: number) => {
    if (!value) {
      return;
    }
    const nextSpace = relationships.find((item) => item.id === value);
    if (
      (location.pathname.endsWith('/cycle-care') && nextSpace?.type !== 'COUPLE')
      || (location.pathname.endsWith('/offer') && value !== 1)
    ) {
      navigate(`/relationships/${value}`);
      return;
    }
    setSelectedRelationshipId(value);
    const nextPath = buildScopedPathForSelectedSpace(location, value);
    if (nextPath) {
      navigate(nextPath);
    }
  };

  const handleToggleSidebar = () => {
    setSidebarCollapsed((value) => {
      const nextValue = !value;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(nextValue));
      } catch {
        // Ignore storage failures so the layout remains interactive.
      }
      return nextValue;
    });
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchRelationshipThemeStatus();
    const refreshOnReturn = () => {
      if (document.visibilityState === 'visible') fetchRelationshipThemeStatus();
    };
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => document.removeEventListener('visibilitychange', refreshOnReturn);
  }, [fetchRelationshipThemeStatus, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && !user) {
      fetchCurrentUser().catch(() => undefined);
    }
  }, [fetchCurrentUser, isAuthenticated, user]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchBackgroundSetting().catch(() => undefined);
    }
  }, [fetchBackgroundSetting, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotificationUnreadCount(0);
      return undefined;
    }

    const refreshUnreadCount = () => {
      getNotificationUnreadCount()
        .then((response) => setNotificationUnreadCount(response.data.data.count))
        .catch(() => undefined);
    };
    refreshUnreadCount();
    const timer = window.setInterval(refreshUnreadCount, 60_000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated]);

  useEffect(() => {
    if (hasRelationship(relationships, routeRelationshipId)) {
      setSelectedRelationshipId(routeRelationshipId);
    }
  }, [relationships, routeRelationshipId]);

  useLayoutEffect(() => {
    setMobileMenuOpen(false);
    const el = content.current;
    if (!el || location.hash) return;
    const key = `lifelink:scroll:${location.key}:${location.pathname}${location.search}`;
    const top = Number(sessionStorage.getItem(key)) || 0;
    let saved = top;
    const track = () => { saved = el.scrollTop; };
    el.addEventListener('scroll', track);
    el.scrollTop = top;
    const observer = new ResizeObserver(() => {
      el.scrollTop = top;
      if (el.scrollTop >= top - 1) observer.disconnect();
    });
    if (el.firstElementChild && el.scrollTop < top) observer.observe(el.firstElementChild);
    const stop = () => observer.disconnect();
    el.addEventListener('wheel', stop);
    el.addEventListener('touchstart', stop);
    const timeout = setTimeout(stop, 5000);
    return () => {
      stop();
      clearTimeout(timeout);
      el.removeEventListener('wheel', stop);
      el.removeEventListener('touchstart', stop);
      // The old list may already have collapsed to the height of its detail page.
      el.removeEventListener('scroll', track);
      sessionStorage.setItem(key, String(saved));
    };
  }, [location.key, location.pathname, location.search, location.hash]);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (isMobile) navigate('/search');
        else searchInput.current?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [isMobile, navigate]);

  const userMenu: MenuProps = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: t('profile.title') },
      { key: 'settings', icon: <SettingOutlined />, label: t('menu.settings') },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: t('auth.logout'), danger: true },
    ],
    onClick: ({ key }) => {
      if (key === 'logout') {
        logout();
        navigate('/login');
      } else {
        navigate(key === 'settings' ? '/profile#settings' : '/profile');
      }
    },
  };

  const brand = (
    <Link to="/" className="brand" aria-label="LifeLink" onClick={() => setMobileMenuOpen(false)}>
      <BrandMark />
      {!compact && <Wordmark />}
    </Link>
  );

  const menu = (
    <>
      <nav className="sidebar-nav" aria-label={t('menu.navigation')}>
        {navSections.map((section) => {
          const folded = !compact && hiddenGroups.includes(section.key);
          return (
            <section className="nav-section" key={section.key}>
              {!compact && section.key !== 'overview' && (
                <button
                  type="button"
                  className="nav-section-title"
                  aria-expanded={!folded}
                  onClick={() => setHiddenGroups((keys) => folded
                    ? keys.filter((key) => key !== section.key)
                    : [...keys, section.key])}
                >
                  {section.label}
                  <DownOutlined />
                </button>
              )}
              {!folded && section.items.map((item) => (
                <Tooltip key={item.key} title={compact ? item.label : null} placement="right">
                  <Link className="nav-item" aria-label={item.label} aria-current={item.active ? 'page' : undefined}
                    to={item.to} onClick={() => setMobileMenuOpen(false)}>
                    {item.icon}
                    {!compact && <span>{item.label}</span>}
                  </Link>
                </Tooltip>
              ))}
            </section>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        <Link to="/profile#settings" aria-label={t('menu.settings')} title={t('menu.settings')}
          onClick={() => setMobileMenuOpen(false)} className="nav-item">
          <SettingOutlined />{!compact && <span>{t('menu.settings')}</span>}
        </Link>
        {!compact && <LanguageSwitcher />}
      </div>
    </>
  );

  const navItems = navSections.flatMap((group) => group.items);
  const mobileKeys = currentRelationship ? ['home', 'daily', 'space-todos', 'space-calendar'] : ['home', 'spaces', 'focus-rewards'];
  return (
    <div className={`app-shell${compact ? ' is-collapsed' : ''}`}>
      <a className="skip-link" href="#page-content">{t('menu.skipContent')}</a>
      {isMobile ? (
        <Drawer placement="left" title={brand} open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)}
          width="min(310px, 88vw)" className="mobile-navigation" styles={{ body: { padding: 0 } }}>
          {menu}
        </Drawer>
      ) : (
        <aside className="app-sidebar">
          {brand}
          {menu}
        </aside>
      )}
      <main className="app-main-layout">
        <BackgroundLayer />
        <header className="app-header">
          {isMobile && <Link to="/" className="mobile-brand" aria-label="LifeLink"><BrandMark /></Link>}
          {!isMobile && (
            <Button type="text" className="header-icon-button" onClick={handleToggleSidebar}
              icon={compact ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              aria-label={compact ? t('menu.expandSidebar') : t('menu.collapseSidebar')}
              aria-expanded={!compact} />
          )}
          {currentRelationship ? (
            <Select className="space-switcher" aria-label={t('menu.currentSpace')}
              prefix={<TeamOutlined />} value={currentRelationshipId} onChange={handleSpaceChange}
              options={relationships.map((item) => ({ value: item.id, label: item.name }))}
              popupMatchSelectWidth={220} showSearch optionFilterProp="label" />
          ) : (
            <Link className="space-link" to="/relationships">{t('menu.relationships')}</Link>
          )}
          <span className="app-header-title">{pageContext.title}</span>
          <div className="header-actions">
            {isMobile ? (
              <Button type="text" className="header-icon-button" aria-label={t('menu.search')}
                icon={<SearchOutlined />} onClick={() => navigate('/search')} />
            ) : (
              <Input ref={searchInput} className="global-search" value={searchKeyword} prefix={<SearchOutlined />}
                placeholder={t('search.placeholder')} aria-label={t('menu.search')} allowClear
                suffix={!searchKeyword && <kbd>{/mac/i.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onPressEnter={() => handleGlobalSearch(searchKeyword)} />
            )}
            <Badge count={notificationUnreadCount} size="small" overflowCount={99}>
              <Button className="header-icon-button" type="text" icon={<BellOutlined />}
                aria-label={t('notification.title')} onClick={() => setNotificationOpen(true)} />
            </Badge>
            <Dropdown menu={userMenu} trigger={['click']}>
              <button type="button" className="user-chip" aria-label={t('menu.groupAccount')}>
                <Avatar size={32} src={user?.avatarUrl || undefined} className={user?.avatarUrl ? undefined : 'user-avatar-fallback'}>
                  {getAvatarInitial(user?.username)}
                </Avatar>
                <DownOutlined />
              </button>
            </Dropdown>
          </div>
        </header>
        <div className="app-content-scroll" ref={content}>
          <div className="app-content" id="page-content" tabIndex={-1}>
            <Suspense fallback={<PageLoading />}>
              <Outlet context={currentRelationship} key={viewKey} />
            </Suspense>
          </div>
          <footer className="app-footer"><SiteFooter /></footer>
        </div>
        {isMobile && (
          <nav className="mobile-tabs" aria-label={t('menu.navigation')}>
            {mobileKeys.map((key) => {
              const item = navItems.find((link) => link.key === key);
              return item && (
                <Link key={key} to={item.to} aria-current={item.active ? 'page' : undefined}>
                  {item.icon}<span>{item.label}</span>
                </Link>
              );
            })}
            <button type="button" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)}>
              <MenuOutlined /><span>{t('menu.more')}</span>
            </button>
          </nav>
        )}
      </main>
      <NotificationDrawer key={user?.id} onReturn={() => setNotificationOpen(true)} open={notificationOpen} onClose={() => setNotificationOpen(false)}
        onUnreadCountChange={setNotificationUnreadCount} />
    </div>
  );
}

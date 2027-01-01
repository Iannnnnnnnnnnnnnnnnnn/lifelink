import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicOnlyRoute } from './components/PublicOnlyRoute';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForbiddenPage } from './pages/error/ForbiddenPage';
import { NotFoundPage } from './pages/error/NotFoundPage';

const ActivityTimeline = lazy(() => import('./pages/ActivityTimeline').then((page) => ({ default: page.ActivityTimeline })));
const AnniversaryDetail = lazy(() => import('./pages/AnniversaryDetail').then((page) => ({ default: page.AnniversaryDetail })));
const AnniversaryList = lazy(() => import('./pages/AnniversaryList').then((page) => ({ default: page.AnniversaryList })));
const PhilosophyFeatureRoute = lazy(() => import('./components/PhilosophyFeatureRoute').then((page) => ({ default: page.PhilosophyFeatureRoute })));
const CreateAnniversary = lazy(() => import('./pages/CreateAnniversary').then((page) => ({ default: page.CreateAnniversary })));
const CreateRelationship = lazy(() => import('./pages/CreateRelationship').then((page) => ({ default: page.CreateRelationship })));
const CreateDailyPost = lazy(() => import('./pages/CreateDailyPost').then((page) => ({ default: page.CreateDailyPost })));
const CycleCarePage = lazy(() => import('./pages/CycleCarePage').then((page) => ({ default: page.CycleCarePage })));
const CycleDailyReportPage = lazy(() => import('./pages/CycleDailyReportPage').then((page) => ({ default: page.CycleDailyReportPage })));
const DailyPostDetail = lazy(() => import('./pages/DailyPostDetail').then((page) => ({ default: page.DailyPostDetail })));
const DailyTimeline = lazy(() => import('./pages/DailyTimeline').then((page) => ({ default: page.DailyTimeline })));
const DatingRecordsPage = lazy(() => import('./pages/DatingRecordsPage').then((page) => ({ default: page.DatingRecordsPage })));
const FinanceCreateTransaction = lazy(() => import('./pages/FinanceCreateTransaction').then((page) => ({ default: page.FinanceCreateTransaction })));
const FinanceDashboard = lazy(() => import('./pages/FinanceDashboard').then((page) => ({ default: page.FinanceDashboard })));
const FinanceTransactionList = lazy(() => import('./pages/FinanceTransactionList').then((page) => ({ default: page.FinanceTransactionList })));
const FocusHome = lazy(() => import('./pages/Focus/FocusHome').then((page) => ({ default: page.FocusHome })));
const RewardAdminPage = lazy(() => import('./pages/Rewards/RewardCenterPage').then((page) => ({ default: page.RewardAdminPage })));
const RewardCenterPage = lazy(() => import('./pages/Rewards/RewardCenterPage').then((page) => ({ default: page.RewardCenterPage })));
const JoinRelationship = lazy(() => import('./pages/JoinRelationship').then((page) => ({ default: page.JoinRelationship })));
const RelationshipFinance = lazy(() => import('./pages/RelationshipFinance').then((page) => ({ default: page.RelationshipFinance })));
const CalendarPage = lazy(() => import('./pages/calendar/CalendarPage').then((page) => ({ default: page.CalendarPage })));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage').then((page) => ({ default: page.ProfilePage })));
const RelationshipDetail = lazy(() => import('./pages/RelationshipDetail').then((page) => ({ default: page.RelationshipDetail })));
const RelationshipList = lazy(() => import('./pages/RelationshipList').then((page) => ({ default: page.RelationshipList })));
const RelationshipTimelinePage = lazy(() => import('./pages/RelationshipTimelinePage').then((page) => ({ default: page.RelationshipTimelinePage })));
const MemoryAiAssistant = lazy(() => import('./pages/MemoryAiAssistant').then((page) => ({ default: page.MemoryAiAssistant })));
const OfferQuestionBankPage = lazy(() => import('./pages/OfferQuestionBankPage').then((page) => ({ default: page.OfferQuestionBankPage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((page) => ({ default: page.SearchPage })));
const SpaceTodoList = lazy(() => import('./pages/SpaceTodoList').then((page) => ({ default: page.SpaceTodoList })));

export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          {
            index: true,
            element: <Home />,
          },
          {
            path: 'relationships',
            element: <RelationshipList />,
          },
          {
            path: 'search',
            element: <SearchPage />,
          },
          {
            path: 'profile',
            element: <ProfilePage />,
          },
          {
            path: '403',
            element: <ForbiddenPage />,
          },
          {
            path: '404',
            element: <NotFoundPage />,
          },
          {
            path: 'relationships/create',
            element: <CreateRelationship />,
          },
          {
            path: 'relationships/join',
            element: <JoinRelationship />,
          },
          {
            path: 'relationships/:id',
            element: <RelationshipDetail />,
          },
          {
            path: 'relationships/:relationshipId/todos',
            element: <SpaceTodoList />,
          },
          {
            path: 'relationships/:relationshipId/activities',
            element: <ActivityTimeline />,
          },
          {
            path: 'relationships/:relationshipId/timeline',
            element: <RelationshipTimelinePage />,
          },
          {
            path: 'relationships/:relationshipId/memory-ai',
            element: <MemoryAiAssistant />,
          },
          {
            path: 'relationships/:relationshipId/offer',
            element: <OfferQuestionBankPage />,
          },
          {
            path: 'relationships/:relationshipId/calendar',
            element: <CalendarPage />,
          },
          {
            path: 'relationships/:relationshipId/anniversaries',
            element: <AnniversaryList />,
          },
          {
            path: 'relationships/:relationshipId/dating-records',
            element: <DatingRecordsPage />,
          },
          {
            path: 'relationships/:relationshipId/cycle-care',
            element: <CycleCarePage />,
          },
          {
            path: 'relationships/:relationshipId/finance',
            element: <RelationshipFinance />,
          },
          {
            path: 'activities',
            element: <ActivityTimeline />,
          },
          {
            path: 'anniversaries',
            element: <AnniversaryList />,
          },
          {
            path: 'anniversaries/create',
            element: <CreateAnniversary />,
          },
          {
            path: 'anniversaries/:id',
            element: <AnniversaryDetail />,
          },
          {
            path: 'daily',
            element: <DailyTimeline />,
          },
          {
            path: 'daily/create',
            element: <CreateDailyPost />,
          },
          {
            path: 'daily/:id',
            element: <DailyPostDetail />,
          },
          {
            path: 'cycle-care',
            element: <CycleCarePage />,
          },
          {
            path: 'cycle-care/daily',
            element: <CycleDailyReportPage />,
          },
          {
            path: 'finance',
            element: <FinanceDashboard />,
          },
          {
            path: 'finance/transactions',
            element: <FinanceTransactionList />,
          },
          {
            path: 'finance/create',
            element: <FinanceCreateTransaction />,
          },
          {
            path: 'focus',
            element: <FocusHome />,
          },
          {
            path: 'focus/timer',
            element: <FocusHome />,
          },
          {
            path: 'focus-timer',
            element: <FocusHome />,
          },
          {
            path: 'rewards',
            element: <RewardCenterPage />,
          },
          {
            path: 'rewards/admin',
            element: <RewardAdminPage />,
          },
          {
            path: 'philosophy',
            element: <PhilosophyFeatureRoute />,
          },
          {
            path: '*',
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        path: '/login',
        element: <Login />,
      },
      {
        path: '/register',
        element: <Register />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);

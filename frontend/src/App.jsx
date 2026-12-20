import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import AiTutorDrawer from './components/learning/AiTutorDrawer';
import ProtectedRoute from './components/routing/ProtectedRoute';
import PublicOnlyRoute from './components/routing/PublicOnlyRoute';
import AudienceOnboardingModal from './components/tracks/AudienceOnboardingModal';
import ScreenTimeGuard from './components/tracks/ScreenTimeGuard';
import { FullScreenLoader } from './components/ui/ui';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import { ROLES } from './lib/roles';
import HomePage from './pages/general/Home';

const CoursesCatalog = lazy(() => import('./pages/tracks/CoursesCatalog'));
const CourseDetails = lazy(() => import('./pages/tracks/CourseDetails'));
const Profile = lazy(() => import('./pages/tracks/Profile'));

const LessonViewer = lazy(() => import('./pages/dashboards/LessonViewer'));
const StudentDashboard = lazy(() => import('./pages/dashboards/StudentDashboard'));
const InstructorDashboard = lazy(() => import('./pages/dashboards/InstructorDashboard'));
const InstructorCourseEditor = lazy(() => import('./pages/dashboards/InstructorCourseEditor'));
const AdminDashboard = lazy(() => import('./pages/dashboards/AdminDashboard'));

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

const VerifyCertificate = lazy(() => import('./pages/general/VerifyCertificate'));
const Unauthorized = lazy(() => import('./pages/general/Unauthorized'));
const NotFound = lazy(() => import('./pages/general/NotFound'));

export default function App() {
  const { pathname } = useLocation();
  const isLearnPage = pathname.startsWith('/learn/');
  return (
    <>
      <ScreenTimeGuard>
        <Suspense fallback={<FullScreenLoader />}>
          <Routes>
            {}
            <Route path="/" element={<HomePage />} />

            {}
            <Route element={<PublicLayout />}>
              <Route path="/courses" element={<CoursesCatalog />} />
              <Route path="/courses/:slug" element={<CourseDetails />} />
              <Route path="/verify/:certificateCode" element={<VerifyCertificate />} />
            </Route>

            {}
            <Route path="/courses/:slug/preview/:lessonSlug" element={<LessonViewer />} />

            {}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {}
            <Route element={<ProtectedRoute />}>
              {}
              <Route path="/learn/:courseId" element={<LessonViewer />} />
              <Route path="/learn/:courseId/lessons/:lessonId" element={<LessonViewer />} />

              {}
              <Route element={<DashboardLayout />}>
                <Route path="/profile" element={<Profile />} />
                <Route element={<ProtectedRoute roles={[ROLES.STUDENT]} />}>
                  <Route path="/student" element={<StudentDashboard />} />
                </Route>
                <Route element={<ProtectedRoute roles={[ROLES.INSTRUCTOR]} />}>
                  <Route path="/instructor" element={<InstructorDashboard />} />
                  <Route path="/instructor/courses/new" element={<InstructorCourseEditor />} />
                  <Route path="/instructor/courses/:courseId" element={<InstructorCourseEditor />} />
                </Route>
                <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                </Route>
              </Route>
              <Route path="/unauthorized" element={<Unauthorized />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ScreenTimeGuard>
      <AudienceOnboardingModal />
      {!isLearnPage && <AiTutorDrawer />}
    </>
  );
}
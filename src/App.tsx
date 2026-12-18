/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AcademyProvider, useAcademy } from './context/AcademyContext';

// Public Pages (5)
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ProgramPage } from './pages/public/ProgramPage';
import { PublicTypingPage } from './pages/public/PublicTypingPage';
import { AdmissionsPage } from './pages/public/AdmissionsPage';
import { ReceiptVerificationPage } from './pages/public/ReceiptVerificationPage';
import { ParentPortalPage } from './pages/public/ParentPortalPage';

// Student Portal Pages (10)
import { StudentLoginPage } from './pages/student/StudentLoginPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentDailyTypingPage } from './pages/student/StudentDailyTypingPage';
import { StudentDailyTestPage } from './pages/student/StudentDailyTestPage';
import { StudentDailyDiaryPage } from './pages/student/StudentDailyDiaryPage';
import { StudentAttendancePage } from './pages/student/StudentAttendancePage';
import { StudentFeesPage } from './pages/student/StudentFeesPage';
import { StudentLearningHubPage } from './pages/student/StudentLearningHubPage';
import { StudentProgressPage } from './pages/student/StudentProgressPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';

// Admin Console Pages (10)
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminAddStudentPage } from './pages/admin/AdminAddStudentPage';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage';
import { AdminFeesPage } from './pages/admin/AdminFeesPage';
import { AdminExpensesPage } from './pages/admin/AdminExpensesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminLearningOpsPage } from './pages/admin/AdminLearningOpsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

const RequireStudent: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { session, authLoading, studentsLoading } = useAcademy();
  if (authLoading || studentsLoading) return <div className="min-h-screen grid place-items-center text-midnight-navy">Checking your account…</div>;
  if (!session || session.role !== 'student') {
    return <Navigate to="/student/login" replace />;
  }
  return children;
};

const RequireAdmin: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { session, authLoading, studentsLoading } = useAcademy();
  if (authLoading || studentsLoading) return <div className="min-h-screen grid place-items-center text-midnight-navy">Checking your account…</div>;
  if (!session || (session.role !== 'super_admin' && session.role !== 'batch_admin')) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
};

export default function App() {
  return (
    <AcademyProvider>
      <OfflineIndicator />
      <BrowserRouter>
        <Routes>
          {/* Public & Parent Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/programs/all-in-one" element={<ProgramPage />} />
          <Route path="/typing" element={<PublicTypingPage />} />
          <Route path="/admissions" element={<AdmissionsPage />} />
          <Route path="/verify-receipt" element={<ReceiptVerificationPage />} />
          <Route path="/parent" element={<ParentPortalPage />} />
          <Route path="/parent/:token" element={<ParentPortalPage />} />

          {/* Student Portal Routes (10 — Single /student/daily-typing route) */}
          <Route path="/student/login" element={<StudentLoginPage />} />
          <Route
            path="/student/dashboard"
            element={
              <RequireStudent>
                <StudentDashboardPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/daily-typing"
            element={
              <RequireStudent>
                <StudentDailyTypingPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/daily-test"
            element={
              <RequireStudent>
                <StudentDailyTestPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/daily-diary"
            element={
              <RequireStudent>
                <StudentDailyDiaryPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/attendance"
            element={
              <RequireStudent>
                <StudentAttendancePage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/fees"
            element={
              <RequireStudent>
                <StudentFeesPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/learning"
            element={
              <RequireStudent>
                <StudentLearningHubPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/progress"
            element={
              <RequireStudent>
                <StudentProgressPage />
              </RequireStudent>
            }
          />
          <Route
            path="/student/profile"
            element={
              <RequireStudent>
                <StudentProfilePage />
              </RequireStudent>
            }
          />

          {/* Admin Console Routes (10) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/dashboard"
            element={
              <RequireAdmin>
                <AdminDashboardPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/students"
            element={
              <RequireAdmin>
                <AdminStudentsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/students/new"
            element={
              <RequireAdmin>
                <AdminAddStudentPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/students/:studentId"
            element={
              <RequireAdmin>
                <AdminStudentsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/attendance"
            element={
              <RequireAdmin>
                <AdminAttendancePage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/fees"
            element={
              <RequireAdmin>
                <AdminFeesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/expenses"
            element={
              <RequireAdmin>
                <AdminExpensesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <RequireAdmin>
                <AdminReportsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/learning-operations"
            element={
              <RequireAdmin>
                <AdminLearningOpsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <RequireAdmin>
                <AdminSettingsPage />
              </RequireAdmin>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AcademyProvider>
  );
}

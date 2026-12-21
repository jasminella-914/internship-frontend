import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DataProvider from './context/DataProvider';
import AuthProvider from './context/AuthProvider';
import ToastProvider from './context/ToastProvider';
import { useAuth } from './context/hooks';
import { ROLES } from './data/mockData';
import { ROLE_HOME } from './config/navigation';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/shared/Login';
import Activate from './pages/shared/Activate';
import NotFound from './pages/shared/NotFound';
import ComingSoon from './pages/shared/ComingSoon';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentRequirements from './pages/student/StudentRequirements';
import HteDirectory from './pages/student/HteDirectory';
import DtrJournal from './pages/student/DtrJournal';
import StudentSettings from './pages/student/StudentSettings';

import SupervisorDashboard from './pages/supervisor/SupervisorDashboard';
import ReviewQueue from './pages/supervisor/ReviewQueue';
import EvaluationPage from './pages/supervisor/EvaluationPage';

import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import Students from './pages/coordinator/Students';
import RequirementsSetup from './pages/coordinator/RequirementsSetup';
import Reports from './pages/coordinator/Reports';
import SoRequirements from './pages/coordinator/SoRequirements';
import SipReports from './pages/coordinator/SipReports';
import AccountSettings from './pages/shared/AccountSettings';
import Monitoring from './pages/coordinator/Monitoring';
import Grades from './pages/coordinator/Grades';
import MoaHte from './pages/coordinator/MoaHte';

import { ChairDashboard, ChairRequirements, ChairMoas, ChairEvaluations, ChairReports } from './pages/chair/ChairPages';
import { OvcaaDashboard, OvcaaRequirements, OvcaaMoaDeployments, OvcaaEvaluations, OvcaaReports } from './pages/ovcaa/OvcaaPages';
import UserAccounts from './pages/ovcaa/UserAccounts';
import { OvcsasDashboard, OvcsasDocuments } from './pages/ovcsas/OvcsasPages';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? ROLE_HOME[user.role_id] : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <DataProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/activate/:token" element={<Activate />} />

              {/* Menu paths follow the revised design (config/navigation.js).
                  Screens not rebuilt yet show ComingSoon. */}
              <Route path="/student" element={<ProtectedRoute role={ROLES.STUDENT} />}>
                <Route index element={<StudentDashboard />} />
                <Route path="requirements" element={<StudentRequirements />} />
                <Route path="htes" element={<HteDirectory />} />
                <Route path="dtr" element={<DtrJournal />} />
                <Route path="settings" element={<StudentSettings />} />
                {/* old paths, kept so existing links still work */}
                <Route path="hte-directory" element={<Navigate to="/student/htes" replace />} />
                <Route path="journal" element={<Navigate to="/student/dtr" replace />} />
                <Route path="rate-hte" element={<Navigate to="/student/dtr" replace />} />
              </Route>

              <Route path="/supervisor" element={<ProtectedRoute role={ROLES.SUPERVISOR} />}>
                <Route index element={<SupervisorDashboard />} />
                <Route path="dtr" element={<ReviewQueue initialTab="dtr" />} />
                <Route path="reports" element={<ReviewQueue initialTab="journal" />} />
                <Route path="feedback" element={<ComingSoon title="Feedback" />} />
                <Route path="evaluation" element={<EvaluationPage />} />
                <Route path="settings" element={<ComingSoon title="Settings" />} />
                <Route path="review" element={<Navigate to="/supervisor/dtr" replace />} />
              </Route>

              <Route path="/coordinator" element={<ProtectedRoute role={ROLES.COORDINATOR} />}>
                <Route index element={<CoordinatorDashboard />} />
                <Route path="requirements-setup" element={<RequirementsSetup />} />
                <Route path="students" element={<Students />} />
                <Route path="reports" element={<Reports />} />
                <Route path="so" element={<SoRequirements />} />
                <Route path="htes" element={<MoaHte />} />
                <Route path="monitoring" element={<Monitoring />} />
                <Route path="grades" element={<Grades />} />
                <Route path="sip" element={<SipReports />} />
                <Route path="settings" element={<AccountSettings />} />
                <Route path="pre-internship" element={<Navigate to="/coordinator/students" replace />} />
                <Route path="grading" element={<Navigate to="/coordinator/grades" replace />} />
                <Route path="moa-hte" element={<Navigate to="/coordinator/htes" replace />} />
              </Route>

              <Route path="/chair" element={<ProtectedRoute role={ROLES.CHAIRPERSON} />}>
                <Route index element={<ChairDashboard />} />
                <Route path="requirements" element={<ChairRequirements />} />
                <Route path="students" element={<ComingSoon title="Students" />} />
                <Route path="evaluations" element={<ChairEvaluations />} />
                <Route path="htes" element={<ChairMoas />} />
                <Route path="sip" element={<ChairReports />} />
                <Route path="settings" element={<ComingSoon title="Settings" />} />
                <Route path="moas" element={<Navigate to="/chair/htes" replace />} />
                <Route path="reports" element={<Navigate to="/chair/sip" replace />} />
              </Route>

              <Route path="/ovcaa" element={<ProtectedRoute role={ROLES.OVCAA} />}>
                <Route index element={<OvcaaDashboard />} />
                <Route path="programs" element={<OvcaaRequirements />} />
                <Route path="packets" element={<ComingSoon title="SO Packets" />} />
                <Route path="htes" element={<OvcaaMoaDeployments />} />
                <Route path="evaluations" element={<OvcaaEvaluations />} />
                <Route path="sip" element={<OvcaaReports />} />
                <Route path="accounts" element={<UserAccounts />} />
                <Route path="audit" element={<ComingSoon title="Audit Log" />} />
                <Route path="settings" element={<ComingSoon title="Settings" />} />
                <Route path="requirements" element={<Navigate to="/ovcaa/programs" replace />} />
                <Route path="moa-deployments" element={<Navigate to="/ovcaa/htes" replace />} />
                <Route path="reports" element={<Navigate to="/ovcaa/sip" replace />} />
                <Route path="users" element={<Navigate to="/ovcaa/accounts" replace />} />
              </Route>

              <Route path="/ovcsas" element={<ProtectedRoute role={ROLES.OVCSAS} />}>
                <Route index element={<OvcsasDashboard />} />
                <Route path="verify" element={<OvcsasDocuments />} />
                <Route path="packets" element={<ComingSoon title="SO Packets" />} />
                <Route path="students" element={<ComingSoon title="Students" />} />
                <Route path="returned" element={<ComingSoon title="Returned & Originals" />} />
                <Route path="activity" element={<ComingSoon title="My Activity" />} />
                <Route path="settings" element={<ComingSoon title="Settings" />} />
                <Route path="documents" element={<Navigate to="/ovcsas/verify" replace />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </DataProvider>
    </BrowserRouter>
  );
}

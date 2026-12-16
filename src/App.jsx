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

import StudentDashboard from './pages/student/StudentDashboard';
import StudentRequirements from './pages/student/StudentRequirements';
import HteDirectory from './pages/student/HteDirectory';
import DtrPage from './pages/student/DtrPage';
import JournalPage from './pages/student/JournalPage';
import RateHte from './pages/student/RateHte';
import StudentSettings from './pages/student/StudentSettings';

import SupervisorDashboard from './pages/supervisor/SupervisorDashboard';
import ReviewQueue from './pages/supervisor/ReviewQueue';
import EvaluationPage from './pages/supervisor/EvaluationPage';

import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import PreInternship from './pages/coordinator/PreInternship';
import Monitoring from './pages/coordinator/Monitoring';
import Grading from './pages/coordinator/Grading';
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

              <Route path="/student" element={<ProtectedRoute role={ROLES.STUDENT} />}>
                <Route index element={<StudentDashboard />} />
                <Route path="requirements" element={<StudentRequirements />} />
                <Route path="hte-directory" element={<HteDirectory />} />
                <Route path="dtr" element={<DtrPage />} />
                <Route path="journal" element={<JournalPage />} />
                <Route path="rate-hte" element={<RateHte />} />
                <Route path="settings" element={<StudentSettings />} />
              </Route>

              <Route path="/supervisor" element={<ProtectedRoute role={ROLES.SUPERVISOR} />}>
                <Route index element={<SupervisorDashboard />} />
                <Route path="review" element={<ReviewQueue />} />
                <Route path="evaluation" element={<EvaluationPage />} />
              </Route>

              <Route path="/coordinator" element={<ProtectedRoute role={ROLES.COORDINATOR} />}>
                <Route index element={<CoordinatorDashboard />} />
                <Route path="pre-internship" element={<PreInternship />} />
                <Route path="monitoring" element={<Monitoring />} />
                <Route path="grading" element={<Grading />} />
                <Route path="moa-hte" element={<MoaHte />} />
              </Route>

              <Route path="/chair" element={<ProtectedRoute role={ROLES.CHAIRPERSON} />}>
                <Route index element={<ChairDashboard />} />
                <Route path="requirements" element={<ChairRequirements />} />
                <Route path="moas" element={<ChairMoas />} />
                <Route path="evaluations" element={<ChairEvaluations />} />
                <Route path="reports" element={<ChairReports />} />
              </Route>

              <Route path="/ovcaa" element={<ProtectedRoute role={ROLES.OVCAA} />}>
                <Route index element={<OvcaaDashboard />} />
                <Route path="requirements" element={<OvcaaRequirements />} />
                <Route path="moa-deployments" element={<OvcaaMoaDeployments />} />
                <Route path="evaluations" element={<OvcaaEvaluations />} />
                <Route path="reports" element={<OvcaaReports />} />
                <Route path="users" element={<UserAccounts />} />
              </Route>

              <Route path="/ovcsas" element={<ProtectedRoute role={ROLES.OVCSAS} />}>
                <Route index element={<OvcsasDashboard />} />
                <Route path="documents" element={<OvcsasDocuments />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </DataProvider>
    </BrowserRouter>
  );
}

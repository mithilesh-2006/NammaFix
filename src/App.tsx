import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { IssueDetailsPage } from './pages/IssueDetailsPage';
import { IssuesDashboardPage } from './pages/IssuesDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { ModeratorDashboardPage } from './pages/ModeratorDashboardPage';
import { ModeratorLoginPage } from './pages/ModeratorLoginPage';
import { ReportIssuePage } from './pages/ReportIssuePage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/issues" element={<IssuesDashboardPage />} />
            <Route path="/issues/:id" element={<IssueDetailsPage />} />
            <Route path="/report" element={<ReportIssuePage />} />
            <Route path="/moderator" element={<ModeratorDashboardPage />} />
            <Route path="/moderator/login" element={<ModeratorLoginPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;

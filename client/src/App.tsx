import { Outlet, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import AdminPage from './admin/AdminPage';
import ActsRulesPage from './pages/ActsRulesPage';
import AwarenessPage from './pages/AwarenessPage';
import DisclosurePage from './pages/DisclosurePage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import PrivacyPage from './pages/PrivacyPage';
import StockPage from './pages/StockPage';
import TermsPage from './pages/TermsPage';
import { ThemeProvider } from './theme';

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route element={<Layout><Outlet /></Layout>}>
          <Route path="/" element={<HomePage />} />
          <Route path="/disclosure" element={<DisclosurePage />} />
          <Route path="/stock" element={<StockPage />} />
          <Route path="/acts-rules" element={<ActsRulesPage />} />
          <Route path="/awareness" element={<AwarenessPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </ThemeProvider>
  );
}

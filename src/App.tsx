import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { HomePage } from './pages/HomePage';
import { RemembrancePage } from './pages/RemembrancePage';
import { GalleryPage } from './pages/GalleryPage';
import { WorkPage } from './pages/WorkPage';
import { TransparencyPage } from './pages/TransparencyPage';
import { ContributorsPage } from './pages/ContributorsPage';
import { ContributePage } from './pages/ContributePage';
import { AboutPage } from './pages/AboutPage';
import { AssistancePage } from './pages/AssistancePage';
import { LegalPage } from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';

const AppShell: React.FC = () => {
  const { route } = useApp();

  const renderPage = () => {
    switch (route) {
      case '/remembrance':
        return <RemembrancePage />;
      case '/gallery':
        return <GalleryPage />;
      case '/work':
        return <WorkPage />;
      case '/transparency':
        return <TransparencyPage />;
      case '/contributors':
        return <ContributorsPage />;
      case '/contribute':
        return <ContributePage />;
      case '/about':
        return <AboutPage />;
      case '/assistance':
        return <AssistancePage />;
      case '/privacy':
        return <LegalPage kind="privacy" />;
      case '/terms':
        return <LegalPage kind="terms" />;
      case '/safeguarding':
        return <LegalPage kind="safeguarding" />;
      case '/contact':
        return <LegalPage kind="contact" />;
      case '/admin':
        return <AdminPage />;
      case '/':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-[var(--ink-primary)] transition-colors relative">
      <SiteHeader />
      <main className={route === '/' ? 'flex-1' : 'flex-1 relative z-10'}>{renderPage()}</main>
      <SiteFooter />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

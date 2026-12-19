import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import { useSettings } from './lib/settings';
import Home from './pages/Home';
import Learn from './pages/Learn';

const ChapterPage = lazy(() => import('./pages/ChapterPage'));
const Progress = lazy(() => import('./pages/Progress'));
const Flashcards = lazy(() => import('./pages/Flashcards'));
const Glossary = lazy(() => import('./pages/Glossary'));
const Notes = lazy(() => import('./pages/Notes'));
const Library = lazy(() => import('./pages/Library'));
const Chat = lazy(() => import('./pages/Chat'));
const News = lazy(() => import('./pages/News'));
const Lab = lazy(() => import('./pages/Lab'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

/** Remount the chapter page per chapter so quiz answers, notes and widgets never carry over. */
function ChapterRoute() {
  const { id } = useParams();
  return <ChapterPage key={id} />;
}

export default function App() {
  const [s] = useSettings();
  const loc = useLocation();
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = s.theme === 'dark' || (s.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [s.theme]);

  return (
    <Layout>
      <ErrorBoundary resetKey={loc.pathname}>
        <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading…</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/learn/:id" element={<ChapterRoute />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/library" element={<Library />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/news" element={<News />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

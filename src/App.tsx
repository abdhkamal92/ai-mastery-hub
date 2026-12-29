import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { moduleOf } from './content/modules';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import { useSettings } from './lib/settings';
import Home from './pages/Home';
import Learn from './pages/Learn';

const loadChapter = () => import('./pages/ChapterPage');
const loadNews = () => import('./pages/News');
const loadCards = () => import('./pages/Flashcards');
const loadChat = () => import('./pages/Chat');
const ChapterPage = lazy(loadChapter);
const Progress = lazy(() => import('./pages/Progress'));
const Flashcards = lazy(loadCards);
const Glossary = lazy(() => import('./pages/Glossary'));
const Notes = lazy(() => import('./pages/Notes'));
const Library = lazy(() => import('./pages/Library'));
const Chat = lazy(loadChat);
const News = lazy(loadNews);
const Lab = lazy(() => import('./pages/Lab'));
const ArchLabPage = lazy(() => import('./pages/ArchLabPage'));
const Review = lazy(() => import('./pages/Review'));
const KnowledgeMap = lazy(() => import('./pages/KnowledgeMap'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const Exam = lazy(() => import('./pages/Exam'));
const CertificatePage = lazy(() => import('./pages/CertificatePage'));
const Verify = lazy(() => import('./pages/Verify'));
const About = lazy(() => import('./pages/About'));
const SlidesPage = lazy(() => import('./pages/SlidesPage'));
const RenderVideo = lazy(() => import('./pages/RenderVideo'));
const Lesson = lazy(() => import('./pages/Lesson'));
const ModuleReview = lazy(() => import('./pages/ModuleReview'));

/** Remount the chapter page per chapter so quiz answers, notes and widgets never carry over. */
function ChapterRoute() {
  const { id = '' } = useParams();
  const to = moduleOf(id);
  if (to !== id) return <Navigate to={`/learn/${to}`} replace />;
  return <ChapterPage key={id} />;
}

/** Chapters merged into a module keep working links: send them to the module that now holds them. */
function ModuleRedirect({ base, children }: { base: string; children: ReactNode }) {
  const { id = '' } = useParams();
  const to = moduleOf(id);
  const loc = useLocation();
  if (to !== id) return <Navigate to={`${base}/${to}${base === '/learn' ? '/review' : ''}${loc.search}`} replace />;
  return <>{children}</>;
}

function LessonRoute() {
  const { id } = useParams();
  return <Lesson key={id} />;
}

export default function App() {
  const [s] = useSettings();
  const loc = useLocation();
  // Warm the bottom-bar pages once the app is idle, so the first tap doesn't wait for a download and parse.
  useEffect(() => {
    const warm = () => {
      for (const f of [loadNews, loadChapter, loadCards, loadChat]) void f().catch(() => undefined);
    };
    const idle = 'requestIdleCallback' in window;
    const id = idle ? window.requestIdleCallback(warm, { timeout: 4000 }) : window.setTimeout(warm, 2500);
    return () => {
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, []);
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
            <Route path="/learn/:id/review" element={<ModuleRedirect base="/learn"><ModuleReview /></ModuleRedirect>} />
            <Route path="/lesson/:id" element={<LessonRoute />} />
            <Route path="/slides/:id" element={<ModuleRedirect base="/slides"><SlidesPage /></ModuleRedirect>} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/arch" element={<ArchLabPage />} />
            <Route path="/review" element={<Review />} />
            <Route path="/map" element={<KnowledgeMap />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/library" element={<Library />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/news" element={<News />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/exam/:stage" element={<Exam />} />
            <Route path="/certificate/:stage" element={<CertificatePage />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/about" element={<About />} />
            <Route path="/privacy" element={<About privacy />} />
            <Route path="/render/:id" element={<RenderVideo />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

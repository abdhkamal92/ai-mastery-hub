import { Link } from 'react-router-dom';
import { version } from '../../package.json';
import { cloudEnabled } from '../lib/cloudConfig';
import { NEWS_SOURCES } from '../content/newsSources';

const REPO = 'https://github.com/abdhkamal92/ai-mastery-hub';

/** About the app, and the privacy policy (also reachable at /privacy). */
export default function About({ privacy = false }: { privacy?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="relative overflow-hidden rounded-3xl bg-[radial-gradient(120%_140%_at_0%_100%,#06123d_0%,#29439f_60%,#4e8fe0_100%)] p-6 text-white">
        <div className="flex items-center gap-3">
          <img src="./favicon.svg" alt="" className="h-12 w-12" />
          <div>
            <h1 className="text-2xl font-extrabold">AI Mastery Hub</h1>
            <div className="text-sm text-blue-100">Version {version} · AI Academy</div>
          </div>
        </div>
      </header>

      {!privacy && (
        <>
          <section className="card space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">What this is</h2>
            <p>A self-paced academy for designing AI-powered systems (context, retrieval, agents, tools, MCP, evals, security, cost) and for using Claude, ChatGPT, Gemini, Microsoft 365 Copilot and coding agents at an expert level. It has 31 modules in four stages, short video lessons, interactive simulations, quizzes, hands-on labs, stage exams and certificates of completion.</p>
          </section>
          <section className="card space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Accuracy</h2>
            <p>Concepts are evergreen. Platform features, plans and limits change often, so platform modules are dated snapshots with links to official sources. Check the official documentation before you rely on a specific feature or price.</p>
            <p>Certificates record self-paced study in this app. They are not accredited qualifications.</p>
          </section>
          <section className="card space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Trademarks</h2>
            <p>This app is independent and is not affiliated with, endorsed by or sponsored by Anthropic, OpenAI, Google, Microsoft or any other company it mentions. Product names are trademarks of their owners and are used only to describe the products.</p>
          </section>
        </>
      )}

      <section className="card space-y-3 text-sm text-slate-700 dark:text-slate-300" id="privacy">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Privacy policy</h2>
        <p className="text-xs text-slate-500">Applies to version {version} of the app and website.</p>
        {cloudEnabled ? <p><strong>Private to one account, no tracking.</strong> This website opens only for its owner. Progress, notes, quiz and exam results, certificates, flashcards and most settings are stored in the owner’s own Supabase project so they follow the owner between devices. The Gemini key and library documents stay on the device. There are no analytics and no advertising.</p> : <p><strong>No account, no tracking.</strong> The app has no sign-in, no analytics, no advertising and no server of its own. Your progress, notes, quiz and exam results, certificates, flashcards and library documents are stored only on your device.</p>}
        <p><strong>What leaves your device, and only when you use it:</strong></p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>News</strong> (if turned on in Settings): the Android app downloads public RSS and Atom feeds from {NEWS_SOURCES.length} publishers; the website loads a daily snapshot of the same feeds. These requests send nothing about you beyond what any web request does.</li>
          <li><strong>AI tutor, document chat and prompt lab</strong>: only if you add your own Gemini API key. Your questions and the passages they need are sent directly from your device to Google under Google’s terms. On Google’s unpaid tier, content may be used to improve Google’s products, so do not send confidential material. The key stays on your device and is never included in backups.</li>
          <li><strong>“Open in” buttons</strong> open Claude, ChatGPT, Gemini or Copilot in your browser with the lab prompt, under that service’s own terms.</li>
          <li><strong>Narration</strong> uses your device’s speech engine. Some browser voices are online services run by the browser vendor.</li>
        </ul>
        <p><strong>Your control.</strong> Turn news off in Settings. Export a backup or erase everything from Settings.</p>
        <p><strong>Children.</strong> The app is meant for adult professionals and students and does not knowingly collect any data from anyone.</p>
        <p><strong>Contact.</strong> Questions or requests: open an issue on the <a className="text-brand-600 underline dark:text-sky-300" href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">project repository</a>.</p>
      </section>

      {!privacy && (
        <section className="card space-y-2 text-sm text-slate-700 dark:text-slate-300">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Built with</h2>
          <p>React, TypeScript, Vite, Tailwind CSS, Framer Motion, three.js and React Three Fiber, KaTeX, pdf.js and Capacitor, all open-source.</p>
          <div className="flex flex-wrap gap-2 pt-1"><Link className="btn-ghost" to="/privacy">Privacy policy page</Link><Link className="btn-ghost" to="/settings">Settings</Link></div>
        </section>
      )}
    </div>
  );
}

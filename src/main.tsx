import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { startCloud } from './lib/cloud';
import { runModuleMigration } from './lib/runMigration';
import './styles/index.css';

runModuleMigration();
void startCloud().catch((e: unknown) => console.error('Cloud sync did not start', e)).then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
));

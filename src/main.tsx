// Without ./kit/kit.css: that one also brings the family's web fonts, which this app does not use.
import './kit/tokens.css';
import './kit/base.css';
import './index.css';
import './kit';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import ErrorBoundary from './components/ErrorBoundary';
import { watchInstall } from './lib/install';
import { setupPwa } from './pwa';
import { router } from './router';

watchInstall();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>,
);

setupPwa();

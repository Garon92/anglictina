import { createBrowserRouter, redirect, type RouteObject } from 'react-router';
import App, { SplashScreen } from './App';
import RouteError from './components/RouteError';
import type { DrillModule } from './tasks/registry';

type PageModule = { default: React.ComponentType };

// scripts/postbuild.mjs reads the paths from the calls of page('…') and drill('…') below.
function page(path: string | undefined, load: () => Promise<PageModule>): RouteObject {
  const lazy = async () => ({ Component: (await load()).default });
  return path === undefined ? { index: true, lazy } : { path, lazy };
}

/** A page with exercises of one module (they share one component). */
function drill(path: string, module: DrillModule): RouteObject {
  return {
    path,
    lazy: async () => {
      const { default: DrillPage } = await import('./pages/DrillPage');
      return { Component: () => <DrillPage key={module} module={module} /> };
    },
  };
}

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: App,
    HydrateFallback: SplashScreen,
    ErrorBoundary: RouteError,
    children: [
      page(undefined, () => import('./pages/Today')),
      page('lekce', () => import('./lesson/LessonRun')),
      page('practice', () => import('./pages/Practice')),
      page('course', () => import('./pages/Course')),
      page('mistakes', () => import('./pages/Mistakes')),

      page('vocab', () => import('./vocab/VocabPage')),
      page('vocab-topics', () => import('./pages/VocabTopics')),
      page('custom-words', () => import('./pages/CustomWords')),
      page('favorites', () => import('./pages/Favorites')),
      drill('irregular-verbs', 'irregular_verbs'),
      drill('phrasal-verbs', 'phrasal_verbs'),
      drill('idioms', 'idioms'),
      drill('confusables', 'confusables'),
      drill('word-formation', 'word_formation'),

      drill('grammar', 'grammar'),
      drill('articles', 'articles'),
      drill('prepositions', 'prepositions'),
      drill('conditionals', 'conditionals'),
      drill('passive', 'passive_voice'),
      drill('reported-speech', 'reported_speech'),
      drill('word-order', 'word_order'),
      drill('error-correction', 'error_correction'),
      drill('sentence-transform', 'sentence_transform'),
      drill('czech-errors', 'czech_errors'),
      drill('translation', 'translation'),

      page('reading', () => import('./pages/Reading')),
      page('listening', () => import('./pages/Listening')),
      page('writing', () => import('./pages/Writing')),
      page('conversation', () => import('./pages/Conversation')),

      page('mixed-quiz', () => import('./pages/MixedQuiz')),
      page('speed', () => import('./pages/Speed')),
      page('matching', () => import('./pages/Matching')),

      page('grammar-ref', () => import('./pages/GrammarRef')),
      page('tenses', () => import('./pages/Tenses')),
      page('cheatsheet', () => import('./pages/Cheatsheet')),
      page('search', () => import('./pages/Search')),

      page('exam', () => import('./exam/ExamHome')),
      page('exam/run', () => import('./exam/ExamRunner')),
      page('exam/history/:id', () => import('./exam/ExamResult')),
      page('exam/timer', () => import('./exam/ExamTimer')),
      page('diagnostic', () => import('./pages/Diagnostic')),

      page('review', () => import('./pages/Progress')),
      page('settings', () => import('./pages/Settings')),

      // Old addresses
      { path: 'index.html', loader: () => redirect('/') },
      { path: 'study-plan', loader: () => redirect('/') },
      { path: 'favorites-quiz', loader: () => redirect('/favorites') },
      page('*', () => import('./pages/NotFound')),
    ],
  },
];

export const router = createBrowserRouter(routes, { basename: '/anglictina/' });

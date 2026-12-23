import raw from './newsSources.json';

/** The 8 RSS/Atom sources: read directly by the Android app, and daily by the GitHub Action for the website. */
export interface NewsSource {
  name: string;
  url: string;
  platform: string;
  kind?: 'paper' | 'release';
  /** keep only items whose title or summary matches */
  filter?: string;
  /** drop items whose title matches */
  exclude?: string;
}

export const NEWS_SOURCES = raw as NewsSource[];

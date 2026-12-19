import { useStored } from './store';

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  geminiKey: string;
  chatModel: string;
  embedModel: string;
  startDate: string; // ISO date the 12-week plan starts
  hoursPerWeek: number;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  geminiKey: '',
  // As of 2026-12 Google documents `gemini-flash-latest` as an alias for the current Flash model
  // and `gemini-embedding-001` as a stable text embedding model. Both are editable in Settings.
  chatModel: 'gemini-flash-latest',
  embedModel: 'gemini-embedding-001',
  startDate: '',
  hoursPerWeek: 5,
};

export function useSettings() {
  const [s, set] = useStored<Settings>('settings', DEFAULT_SETTINGS);
  const merged = { ...DEFAULT_SETTINGS, ...s };
  return [merged, (patch: Partial<Settings>) => set((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...patch }))] as const;
}

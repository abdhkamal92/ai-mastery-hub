import manifest from '../content/videos/manifest.json';
import type { MgVideo, VideoTiming } from './mg';

/** Modules that have a recorded motion-graphics video, with its length in seconds. */
export const VIDEO_MANIFEST = manifest as Record<string, { duration: number; hash: string; bytes: number }>;

const scripts = import.meta.glob<MgVideo>(['../content/videos/*.json', '!../content/videos/manifest.json'], { import: 'default' });

export const hasMotionVideo = (id: string) => !!VIDEO_MANIFEST[id] && !!scripts[`../content/videos/${id}.json`];

export async function loadVideo(id: string): Promise<{ video: MgVideo; timing: VideoTiming }> {
  const load = scripts[`../content/videos/${id}.json`];
  if (!load) throw new Error(`No video script for ${id}`);
  const [video, timing] = await Promise.all([
    load(),
    fetch(`./lessons/${id}.timing.json`).then((r) => {
      if (!r.ok) throw new Error(`Timing missing for ${id}`);
      return r.json() as Promise<VideoTiming>;
    }),
  ]);
  return { video, timing };
}

export const audioUrl = (id: string) => `./lessons/${id}.ogg`;

/** "9 min" for a recorded video. */
export const videoMinutes = (id: string) => (VIDEO_MANIFEST[id] ? Math.round(VIDEO_MANIFEST[id].duration / 60) : 0);

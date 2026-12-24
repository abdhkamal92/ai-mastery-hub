import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import Stage from '../components/mg/Stage';
import { flatten, type MgVideo, type VideoTiming } from '../lib/mg';
import { loadVideo, videoLang } from '../lib/videos';

declare global {
  interface Window { __mgSet?: (t: number) => void; __mgDuration?: number }
}

/** Bare stage for exporting a lesson to MP4 frame by frame (scripts/tts/render-video.mjs). Not linked in the app. */
export default function RenderVideo() {
  const { id = '' } = useParams();
  const [q] = useSearchParams();
  const lang = q.get('lang') === 'ar' ? videoLang(id, 'ar') : 'en';
  const [d, setD] = useState<{ video: MgVideo; timing: VideoTiming } | null>(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    void loadVideo(id, lang).then(setD);
  }, [id, lang]);
  const flat = useMemo(() => (d ? flatten(d.video) : []), [d]);
  useEffect(() => {
    if (!d) return;
    window.__mgSet = setT;
    window.__mgDuration = d.timing.duration;
  }, [d]);
  if (!d) return null;
  return (
    <div className="fixed left-0 top-0 z-[999] h-[720px] w-[1280px] bg-black">
      <Stage rtl={lang === 'ar'} video={d.video} flat={flat} timing={d.timing} t={t} />
    </div>
  );
}

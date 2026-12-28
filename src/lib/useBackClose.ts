import { useEffect, useRef } from 'react';

/**
 * Let the Android Back button (browser Back on the web) close an overlay instead of leaving the page.
 * Opening adds a history entry for the same URL; Back removes it and closes the overlay, and closing
 * from the UI takes the entry away again.
 */
export function useBackClose(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const token = `${Date.now()}-${Math.random()}`;
    window.history.pushState({ ...window.history.state, overlay: token }, '');
    const onPop = () => {
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Still on our entry: closed from the UI, not by Back or by following a link.
      if (window.history.state?.overlay === token) window.history.back();
    };
  }, [open]);
}

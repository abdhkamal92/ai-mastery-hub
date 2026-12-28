import { Capacitor } from '@capacitor/core';

/**
 * Save a text file. The Android WebView ignores `<a download>`, so the app writes the file to its
 * cache and opens the share sheet (Files, Drive, mail...); the web downloads it.
 */
export async function saveTextFile(name: string, text: string, mime: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const w = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try {
      await Share.share({ title: name, files: [w.uri], dialogTitle: 'Save or send the file' });
    } catch (e) {
      if (!/cancel/i.test((e as Error).message)) throw e;
    }
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Open a stored file such as a PDF. The Android WebView cannot show a blob: URL in a new window, so the
 * app hands a cached copy to the system sheet, where the person picks a viewer; the web opens a tab.
 */
export async function openFile(name: string, blob: Blob): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const data = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
      r.onerror = () => reject(r.error ?? new Error('Could not read the file'));
      r.readAsDataURL(blob);
    });
    const safe = name.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'file';
    const w = await Filesystem.writeFile({ path: /\.pdf$/i.test(safe) ? safe : `${safe}.pdf`, data, directory: Directory.Cache });
    try {
      await Share.share({ title: name, files: [w.uri], dialogTitle: 'Open with' });
    } catch (e) {
      if (!/cancel/i.test((e as Error).message)) throw e;
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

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

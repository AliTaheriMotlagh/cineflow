import { useEffect, useState } from 'react';
import { mediaGet } from './idb';

/** Resolves an IndexedDB media key to an object URL for <img src>. Revokes on change/unmount. */
export function useMediaURL(key?: string, version = 0): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let alive = true;
    let made: string | undefined;
    if (!key) {
      setUrl(undefined);
      return;
    }
    mediaGet(key)
      .then((v) => {
        if (!alive || !v) return;
        made = typeof v === 'string' ? v : URL.createObjectURL(v);
        setUrl(made);
      })
      .catch(() => setUrl(undefined));
    return () => {
      alive = false;
      if (made?.startsWith('blob:')) URL.revokeObjectURL(made);
    };
  }, [key, version]);
  return url;
}

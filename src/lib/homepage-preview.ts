import { createJSONStorage } from 'zustand/middleware';
import { useShop } from '@/store/shop';

// The admin "Live Preview" shows the storefront in an iframe. Instead of the published copy, the iframe
// receives the editor's current, unsaved values from its parent window and shows those.

export const PREVIEW_URL = '/?preview=1';
const DRAFT = 'ryft-preview-draft';
const READY = 'ryft-preview-ready';

const DRAFT_KEYS = [
  'announcement',
  'heroSlides',
  'categoryTiles',
  'homepageSections',
  'promoBanner',
  'trustStrip',
  'marqueeTexts',
  'instagramGallery',
  'instagramHandle',
  'newArrivalsMode',
  'newArrivalIds',
  'bestSellersMode',
  'bestSellerIds',
] as const;

export function isPreviewFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top && new URLSearchParams(window.location.search).get('preview') === '1';
  } catch {
    return false;
  }
}

/** Storefront side: stop saving to this browser, then show whatever draft the editor sends. */
export function startPreviewListener(): () => void {
  useShop.persist.setOptions({
    storage: createJSONStorage(() => ({ getItem: () => null, setItem: () => undefined, removeItem: () => undefined })),
  });
  const onMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    const data = event.data as { type?: string; draft?: Record<string, unknown> } | null;
    if (data?.type !== DRAFT || !data.draft) return;
    const patch = Object.fromEntries(DRAFT_KEYS.filter((k) => data.draft![k] !== undefined).map((k) => [k, data.draft![k]]));
    useShop.setState(patch);
  };
  window.addEventListener('message', onMessage);
  window.parent.postMessage({ type: READY }, window.location.origin);
  return () => window.removeEventListener('message', onMessage);
}

/** Admin side: send the draft to the iframe. */
export function sendPreviewDraft(frame: HTMLIFrameElement | null, draft: Record<string, unknown>): void {
  frame?.contentWindow?.postMessage({ type: DRAFT, draft }, window.location.origin);
}

/** Admin side: run `onReady` whenever the iframe says its storefront has loaded. */
export function onPreviewReady(frame: () => HTMLIFrameElement | null, onReady: () => void): () => void {
  const handler = (event: MessageEvent) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== frame()?.contentWindow) return;
    if ((event.data as { type?: string } | null)?.type === READY) onReady();
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

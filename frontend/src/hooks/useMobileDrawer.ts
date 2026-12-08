import { useId, useLayoutEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { useLocation } from 'react-router-dom';
import { activateMobileDrawer, restoreMobileDrawerFocus } from './mobileDrawerFocus';

export function useMobileDrawer(open: boolean, setOpen: Dispatch<SetStateAction<boolean>>) {
  const drawerRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const pendingRestore = useRef<{ drawer: HTMLElement; opener: HTMLButtonElement } | null>(null);
  const drawerId = useId();
  const location = useLocation();
  useLayoutEffect(() => { setOpen(false); }, [location.key, setOpen]);
  useLayoutEffect(() => {
    if (!open) {
      const pending = pendingRestore.current;
      pendingRestore.current = null;
      if (!pending || openerRef.current !== pending.opener) return;
      // Layout-effect setup runs after the closing DOM commit. The previous
      // effect has already removed inert and detached the focus trap.
      let cancelled = false;
      const restore = () => {
        if (!cancelled && openerRef.current === pending.opener &&
            pending.opener.getAttribute('aria-expanded') === 'false') {
          restoreMobileDrawerFocus(pending.drawer, pending.opener);
        }
      };
      restore();
      // React/browser focus bookkeeping can run at the end of a commit.
      // Retry only if focus is still lost; never steal focus from another control.
      queueMicrotask(restore);
      const frame = window.requestAnimationFrame(restore);
      return () => { cancelled = true; window.cancelAnimationFrame(frame); };
    }
    pendingRestore.current = null;
    const media = window.matchMedia('(max-width: 900px)');
    if (!media.matches) { setOpen(false); return; }
    const drawer = drawerRef.current, opener = openerRef.current;
    if (!drawer || !opener) return;
    const close = () => setOpen(false);
    const onResize = (event: MediaQueryListEvent) => { if (!event.matches) close(); };
    const cleanup = activateMobileDrawer(drawer, opener, close);
    media.addEventListener('change', onResize);
    return () => {
      media.removeEventListener('change', onResize);
      cleanup();
      pendingRestore.current = { drawer, opener };
    };
  }, [open, setOpen]);
  return { drawerRef, openerRef, drawerId };
}

import { useEffect, useRef } from 'react';

/**
 * Android Back button (and browser Back): every open layer (sheet, menu, palette, a non-Today tab)
 * pushes one history entry. Back pops the newest layer instead of closing the app.
 */
const stack: (() => void)[] = [];
let ignore = 0;

window.addEventListener('popstate', () => {
  if (ignore > 0) { ignore--; return; }
  stack.pop()?.();
});

/** Register a layer. Returns a release fn for when the UI closes it itself (removes its history entry). */
export function pushBack(onBack: () => void): () => void {
  stack.push(onBack);
  history.pushState({ spindwin: stack.length }, '');
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const i = stack.indexOf(onBack);
    if (i === -1) return; // already popped by Back
    stack.splice(i, 1);
    ignore++;
    history.back();
  };
}

/** Close `open` things with the Back button. */
export function useBackClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    let popped = false;
    const release = pushBack(() => { popped = true; closeRef.current(); });
    return () => { if (!popped) release(); };
  }, [open]);
}

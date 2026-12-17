// A background tab or a browser history snapshot can outlive a listing grant.
// Hide the old grid before suspension. Some browsers emit both pageshow and
// visibilitychange on return, so request only one fresh document.
export function refreshOnReturn(doc: Document, win: Window, hide: () => void) {
  let stale = false;
  let refreshing = false;
  function suspend() {
    if (!stale) hide();
    stale = true;
  }
  function resume() {
    if (!stale || refreshing || doc.visibilityState !== 'visible') return;
    refreshing = true;
    win.location.reload();
  }
  function onVisibility() {
    if (doc.hidden) suspend();
    else resume();
  }
  function onHide(event: PageTransitionEvent) {
    if (event.persisted) suspend();
  }

  doc.addEventListener('visibilitychange', onVisibility);
  win.addEventListener('pagehide', onHide);
  win.addEventListener('pageshow', resume);
  if (doc.hidden) suspend();
  return () => {
    doc.removeEventListener('visibilitychange', onVisibility);
    win.removeEventListener('pagehide', onHide);
    win.removeEventListener('pageshow', resume);
  };
}

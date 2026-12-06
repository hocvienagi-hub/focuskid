/**
 * Registers the MoodMate service worker (production only) and exposes a tiny
 * event bus so the UI can offer "Cập nhật phiên bản mới" when a new build is ready.
 */
type UpdateListener = (apply: () => void) => void;

const listeners = new Set<UpdateListener>();

export function onServiceWorkerUpdate(listener: UpdateListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyUpdate(worker: ServiceWorker) {
  const apply = () => {
    worker.postMessage('SKIP_WAITING');
  };
  listeners.forEach((l) => l(apply));
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          notifyUpdate(registration.waiting);
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyUpdate(installing);
            }
          });
        });
        // Check for a new version whenever the app comes back to the foreground
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void registration.update();
        });
      })
      .catch(() => undefined);

    // Reload only when an existing version is replaced (not on the very first install)
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing || !hadController) return;
      refreshing = true;
      window.location.reload();
    });
  });
}

import { lazy } from "react";

const RETRY_FLAG = "chunk-retry-reloaded";

/**
 * React.lazy wrapper that recovers from a stale chunk after a new deploy:
 * the browser still has an old index.html referencing a hashed chunk file
 * that no longer exists on the server. On failure, reload once to pick up
 * the new build instead of leaving the user on a broken screen. The
 * sessionStorage guard prevents an infinite reload loop if the failure is
 * a real error rather than a stale deploy.
 */
export function lazyWithRetry(importFn) {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (error) {
      if (!sessionStorage.getItem(RETRY_FLAG)) {
        sessionStorage.setItem(RETRY_FLAG, "1");
        window.location.reload();
        return new Promise(() => {});
      }
      throw error;
    }
  });
}

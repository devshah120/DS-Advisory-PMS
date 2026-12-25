/**
 * The promise, or a rejection once `ms` has passed. The axios client sets no
 * timeout, so a request the server never answers would leave its screen on
 * "Loading…" for good; this turns it into an error the screen can offer to retry.
 */
export function within<T>(ms: number, work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The server took too long to answer.')), ms);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

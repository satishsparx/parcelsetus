let activeRequests = 0;
const subscribers = new Set();

function publishRequestCount() {
  subscribers.forEach(subscriber => subscriber());
}

export function subscribeToApiRequests(subscriber) {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}

export function getApiRequestCount() {
  return activeRequests;
}

export async function apiFetch(...args) {
  activeRequests += 1;
  publishRequestCount();
  try {
    return await fetch(...args);
  } finally {
    activeRequests = Math.max(0, activeRequests - 1);
    publishRequestCount();
  }
}

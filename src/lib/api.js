const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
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

const withBaseUrl = next => request =>
  next({
    ...request,
    url: `${API_URL}/${request.path.replace(/^\/+/, '')}`,
  });

const withJsonDefaults = next => request => {
  const headers = new Headers(request.init.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  return next({ ...request, init: { ...request.init, headers } });
};

const withCredentials = next => request =>
  next({
    ...request,
    init: { credentials: 'include', ...request.init },
  });

const withRequestLifecycle = next => async request => {
  activeRequests += 1;
  publishRequestCount();
  try {
    return await next(request);
  } finally {
    activeRequests = Math.max(0, activeRequests - 1);
    publishRequestCount();
  }
};

const fetchTransport = ({ url, init }) => fetch(url, init);
const apiMiddleware = withRequestLifecycle(
  withCredentials(withJsonDefaults(withBaseUrl(fetchTransport))),
);

export function apiRequest(path, init = {}) {
  return apiMiddleware({ path, init });
}

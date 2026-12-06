import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AlertCircle, Check, X } from 'lucide-react';
import { getApiRequestCount, subscribeToApiRequests } from '../../lib/apiFetch.js';

const FeedbackContext = createContext(null);

export function AppFeedbackProvider({ children }) {
  const requestCount = useSyncExternalStore(subscribeToApiRequests, getApiRequestCount, () => 0);
  const isLoading = requestCount > 0;
  const [showLoader, setShowLoader] = useState(false);
  const [toast, setToast] = useState(null);
  const toastId = useRef(0);
  const toastTimer = useRef(null);

  useEffect(() => {
    if (!requestCount) {
      setShowLoader(false);
      return undefined;
    }

    const timer = window.setTimeout(() => setShowLoader(true), 160);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const notify = useCallback((message, type = 'success') => {
    if (!message) return;
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: ++toastId.current, message, type });
    toastTimer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  return (
    <FeedbackContext.Provider value={{ notify }}>
      {children}
      {showLoader && isLoading && (
        <div className="app-loading-overlay" role="status" aria-live="polite" aria-busy="true">
          <div className="app-loading-card">
            <span className="app-loading-spinner" aria-hidden="true" />
          <span>Working on it…</span>
          </div>
        </div>
      )}
      {toast && (
        <div
          className="toast"
          data-type={toast.type}
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
        >
          {toast.type === 'error' ? <AlertCircle size={17} /> : <Check size={17} />}
          <span>{toast.message}</span>
          <button onClick={dismissToast} aria-label="Dismiss notification">
            <X size={14} />
          </button>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}

export function useAppFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error('useAppFeedback must be used within AppFeedbackProvider.');
  return context;
}

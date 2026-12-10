import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { enqueueToast, removeToast, visibleToasts } from './toastQueue.js';

const ToastContext = createContext(null);
const SUCCESS_DURATION_MS = 6000;

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast must be used within a ToastProvider.');
  return notify;
}

function Toast({ toast, onRemove }) {
  const { id, variant, title, message } = toast;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [closing, setClosing] = useState(false);
  const element = useRef(null);
  const remainingTime = useRef(SUCCESS_DURATION_MS);
  const paused = hovered || focused;

  useEffect(() => {
    if (variant !== 'success' || paused || closing) return;

    const started = performance.now();
    const timer = window.setTimeout(() => setClosing(true), remainingTime.current);
    return () => {
      window.clearTimeout(timer);
      remainingTime.current = Math.max(0, remainingTime.current - (performance.now() - started));
    };
  }, [variant, paused, closing]);

  useEffect(() => {
    if (!closing) return;

    const item = element.current;
    const animations = item.getAnimations?.() ?? [];
    let mounted = true;
    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (mounted) onRemove(id, item);
    });
    return () => { mounted = false; };
  }, [closing, id, onRemove]);

  return (
    <li
      ref={element}
      className="feedback-toast"
      data-variant={variant}
      data-closing={closing || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setFocused(false);
      }}
    >
      <span className="feedback-icon feedback-toast-icon" aria-hidden="true">
        {variant === 'error' ? '!' : '✓'}
      </span>
      <div className="feedback-toast-content">
        {title && <strong>{title}</strong>}
        <p>{message}</p>
      </div>
      <button
        className="feedback-dismiss"
        type="button"
        aria-label={`Dismiss notification: ${title || message}`}
        onClick={() => setClosing(true)}
      >
        <span aria-hidden="true">×</span>
      </button>
    </li>
  );
}

export function ToastProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const nextId = useRef(0);
  const viewport = useRef(null);
  const previousFocus = useRef(null);
  const visible = visibleToasts(queue);

  const notify = useCallback((options) => {
    const id = nextId.current++;
    setQueue((current) => enqueueToast(current, { ...options, id }));
  }, []);

  const handleRemove = useCallback((id, item) => {
    if (item.contains(document.activeElement)) {
      const nextButton = viewport.current?.querySelector('.feedback-toast:not([data-closing]) .feedback-dismiss');
      const target = nextButton ?? previousFocus.current;
      if (target instanceof HTMLElement && target.isConnected) target.focus();
    }
    setQueue((current) => removeToast(current, id));
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="feedback-sr-only" role="status" aria-atomic="false" aria-relevant="additions">
        {visible.filter(({ variant }) => variant === 'success').map(({ id, title, message }) => (
          <div key={id}>{title ? `${title}. ${message}` : message}</div>
        ))}
      </div>
      <div className="feedback-sr-only" role="alert" aria-atomic="false" aria-relevant="additions">
        {visible.filter(({ variant }) => variant === 'error').map(({ id, title, message }) => (
          <div key={id}>{title ? `${title}. ${message}` : message}</div>
        ))}
      </div>
      {visible.length > 0 && (
        <ol
          ref={viewport}
          className="feedback-toasts"
          aria-label="Notifications"
          onFocus={(event) => {
            const previous = event.relatedTarget;
            if (previous instanceof HTMLElement && !event.currentTarget.contains(previous)) {
              previousFocus.current = previous;
            }
          }}
        >
          {visible.map((toast) => <Toast key={toast.id} toast={toast} onRemove={handleRemove} />)}
        </ol>
      )}
    </ToastContext.Provider>
  );
}

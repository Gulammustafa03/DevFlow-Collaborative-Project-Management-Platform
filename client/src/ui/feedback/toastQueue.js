const MAX_VISIBLE_TOASTS = 3;

export function enqueueToast(queue, { id, variant = 'success', title = '', message }) {
  const toast = { id, variant, title: title.trim(), message: message.trim() };
  if (!toast.message) return queue;

  const duplicate = queue.some((queued) => (
    queued.variant === toast.variant &&
    queued.title === toast.title &&
    queued.message === toast.message
  ));
  return duplicate ? queue : [...queue, toast];
}

export function removeToast(queue, id) {
  return queue.filter((toast) => toast.id !== id);
}

export function visibleToasts(queue) {
  return queue.slice(0, MAX_VISIBLE_TOASTS);
}

import { useId, useLayoutEffect, useRef } from 'react';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);

  useLayoutEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    cancelRef.current.focus();

    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [open]);

  function wrapTab(event) {
    if (event.key !== 'Tab') return;

    const start = event.shiftKey ? cancelRef.current : confirmRef.current;
    if (event.target !== start) return;

    event.preventDefault();
    const end = event.shiftKey ? confirmRef.current : cancelRef.current;
    end.focus();
  }

  return (
    <dialog
      ref={dialogRef}
      className="feedback-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onKeyDown={wrapTab}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <span className="feedback-icon feedback-dialog-icon" aria-hidden="true">!</span>
      <h2 id={titleId}>{title}</h2>
      {description && <p id={descriptionId}>{description}</p>}
      <div className="feedback-dialog-actions">
        <button ref={cancelRef} type="button" className="feedback-button" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button ref={confirmRef} type="button" className="feedback-button feedback-button-danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

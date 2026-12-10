import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../ui/feedback/ConfirmDialog.jsx';
import { useToast } from '../ui/feedback/ToastProvider.jsx';

export default function FeedbackPreview() {
  const notify = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [hasSample, setHasSample] = useState(true);
  const restoreButton = useRef(null);

  function removeSample() {
    setHasSample(false);
    setConfirmOpen(false);
    notify({
      title: 'Sample removed',
      message: 'You can restore it from this preview.'
    });
  }

  function restoreSample() {
    setHasSample(true);
    notify({
      title: 'Sample restored',
      message: 'The sample project is available again.'
    });
  }

  return (
    <main className="shell feedback-preview">
      <nav className="nav" aria-label="Main navigation">
        <Link className="brand feedback-link" to="/">◈ DevFlow</Link>
      </nav>

      <header className="feedback-preview-heading">
        <h1>UI feedback</h1>
        <p>Preview how DevFlow reports results and confirms destructive actions.</p>
      </header>

      <div className="feedback-preview-grid">
        <section className="feedback-preview-card">
          <h2>Notifications</h2>
          <p>Show both messages to see them stack. Repeating a message keeps a single notification.</p>
          <div className="feedback-preview-actions">
            <button
              className="feedback-button feedback-button-primary"
              type="button"
              onClick={() => notify({
                title: 'Changes saved',
                message: 'The sample project is up to date.'
              })}
            >
              Show success
            </button>
            <button
              className="feedback-button"
              type="button"
              onClick={() => notify({
                variant: 'error',
                title: 'Couldn’t save changes',
                message: 'Check your connection and try again.'
              })}
            >
              Show error
            </button>
          </div>
        </section>

        <section className="feedback-preview-card">
          <h2>Confirm an action</h2>
          <p>{hasSample ? 'Remove the sample project to try the confirmation dialog.' : 'The sample project was removed.'}</p>
          <div className="feedback-preview-actions">
            <button
              key={hasSample ? 'remove' : 'restore'}
              ref={hasSample ? null : restoreButton}
              className="feedback-button"
              type="button"
              onClick={hasSample ? () => setConfirmOpen(true) : restoreSample}
            >
              {hasSample ? 'Remove sample project' : 'Restore sample project'}
            </button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Remove sample project?"
        description="This removes the sample project from the preview. You can restore it afterward."
        confirmLabel="Remove project"
        fallbackFocusRef={restoreButton}
        onConfirm={removeSample}
        onCancel={() => setConfirmOpen(false)}
      />
    </main>
  );
}

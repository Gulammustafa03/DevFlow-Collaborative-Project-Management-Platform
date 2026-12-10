import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import FeedbackPreview from '../src/pages/FeedbackPreview.jsx';
import { ToastProvider } from '../src/ui/feedback/ToastProvider.jsx';
import '../src/styles.css';
import '../src/ui/feedback/feedback.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <MemoryRouter><FeedbackPreview /></MemoryRouter>
    </ToastProvider>
  </StrictMode>
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { hydrateStorage } from './utils/storage';
import './index.css';
import App from './App.jsx';

hydrateStorage().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});

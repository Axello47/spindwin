import '@fontsource-variable/geist';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/shell.css';
import './styles/views.css';
import './styles/views2.css';
import './styles/calendar.css';
import './styles/auth.css';
import './styles/headsup.css';
import PopupApp from './PopupApp';

// The desktop popup window loads the same bundle; its label tells it to render only the cards.
const isPopup = (window as unknown as { __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label?: string } } } }).__TAURI_INTERNALS__?.metadata?.currentWindow?.label === 'popup';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {isPopup ? <PopupApp /> : <App />}
  </React.StrictMode>,
);

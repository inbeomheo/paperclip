import './index.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App';
import MobileApp from './components/mobile/MobileApp';
import { ModalProvider } from './contexts/ModalContext';

// Check if current path is mobile route
const isMobileRoute = window.location.pathname.startsWith('/m');

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ModalProvider>
      {isMobileRoute ? <MobileApp /> : <App />}
      <Toaster position={isMobileRoute ? 'bottom-center' : 'top-center'} toastOptions={{ className: 'backdrop-blur-xl' }} />
    </ModalProvider>
  </React.StrictMode>
);

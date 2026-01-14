import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import MobileApp from './components/mobile/MobileApp';

// Check if current path is mobile route
const isMobileRoute = window.location.pathname.startsWith('/m');

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {isMobileRoute ? <MobileApp /> : <App />}
  </React.StrictMode>
);

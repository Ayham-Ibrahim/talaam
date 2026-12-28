import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { initMetaPixel } from './lib/metaPixel';
import { initGtm, initGa4 } from './lib/gtm';

initMetaPixel();
initGtm();
initGa4();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

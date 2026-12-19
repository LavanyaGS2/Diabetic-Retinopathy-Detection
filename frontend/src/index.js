import React from 'react';
import ReactDOM from 'react-dom/client';
// You will need to make sure your main App component is in the same folder or path
import App from './App'; 

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
// frontend/src/components/AuthForm.js

import React, { useState } from 'react';
import '../styles/AuthForm.css'; 

function AuthForm({ onLoginSuccess }) {
  // Use a state to toggle between Login (false) and Register (true)
  const [isRegistering, setIsRegistering] = useState(false); 
  const [email, setEmail] = useState(''); // Use email state
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const endpoint = isRegistering ? '/register' : '/login';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Send email instead of username
        body: JSON.stringify({ email, password }), 
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (isRegistering) {
          setMessage(data.message + ' You can now log in.');
          setIsRegistering(false); // Switch to login view
          setEmail(''); // Clear input fields
          setPassword('');
        } else {
          setMessage(data.message);
          // 💡 Pass the email back upon successful login
          onLoginSuccess(email); 
        }
      } else {
        setError(data.error || `Request failed with status ${response.status}`);
      }
    } catch (err) {
      setError('Network error: Could not connect to the server.');
    }
  };

  return (
    <div className="auth-container">
      <h2>{isRegistering ? 'New User Registration' : 'User Login'}</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Email:
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password:
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        
        {message && <p className="auth-message success">{message}</p>}
        {error && <p className="auth-message error">{error}</p>}

        <button type="submit" className="auth-submit-btn">
          {isRegistering ? 'Register' : 'Login'}
        </button>
      </form>
      
      <p className="auth-switch">
        {isRegistering ? 'Already have an account? ' : "Don't have an account? "}
        <button type="button" onClick={() => {
            setIsRegistering(!isRegistering);
            setError(''); // Clear errors when switching
            setMessage('');
        }}>
          {isRegistering ? 'Login Here' : 'Register Here'}
        </button>
      </p>
    </div>
  );
}

export default AuthForm;
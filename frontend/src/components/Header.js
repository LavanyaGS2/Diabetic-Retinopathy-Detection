// frontend/src/components/Header.js

import React from 'react';
import { Eye } from 'lucide-react';
import '../styles/Header.css';

// 💡 1. ACCEPT PROPS: The component now receives currentUser and onLogout
function Header({ currentUser, onLogout }) {
    
    // A simple way to get the first part of the email for display
    const displayName = currentUser ? currentUser.split('@')[0] : 'Guest';

    return (
        <header className="header">
            <div className="header-content">
                <Eye className="header-icon" size={36} />
                <div className="header-text">
                    <h1>AI-Powered Detection and Classification</h1>
                    <p>Diabetic Retinopathy Detection System</p>
                </div>
            </div>
            
            {/* 💡 2. CONDITIONAL RENDERING FOR LOGOUT */}
            {currentUser && (
                <div className="user-info-status">
                    <span className="welcome-message">
                        Welcome, **{displayName}**!
                    </span>
                    <button 
                        onClick={onLogout} 
                        className="logout-btn"
                        title="Click to log out and return to the login screen"
                    >
                        Logout
                    </button>
                </div>
            )}
        </header>
    );
}

export default Header;
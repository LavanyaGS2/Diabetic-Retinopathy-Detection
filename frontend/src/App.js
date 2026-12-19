import React, { useState } from 'react';
import Header from './components/Header';
import ImageUpload from './components/ImageUpload';
import Results from './components/Results';
import HistoryTable from './components/HistoryTable';
import './styles/App.css';
import AuthForm from './components/AuthForm';

function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const handlePrediction = (predictionResult) => {
    
    setResult(predictionResult);
    setError(null);
    setLoading(false); 
  };

  const handleError = (errorMessage) => {
    setError(errorMessage);
    setResult(null);
    setLoading(false);
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
    setLoading(false);
  };
const handleLoginSuccess = (username) => {
    setCurrentUser(username); // Sets the user, triggering main content rendering
};

const handleLogout = () => {
    setCurrentUser(null); // Clears the user, triggering login form rendering
    handleReset();
};

// This is the updated return statement for your App.js file:

return (
    <div className="app-container">
        {/* 💡 IMPORTANT: Pass user state to Header for logout button */}
        <Header currentUser={currentUser} onLogout={handleLogout} /> 

        {/* 🛑 CONDITIONAL RENDERING: Login vs. Main App 🛑 */}
        {!currentUser ? (
            // --- A. SHOW LOGIN PAGE (If currentUser is null) ---
            <main className="auth-main">
                {/* AuthForm handles both login and calls handleLoginSuccess on completion */}
                <AuthForm onLoginSuccess={handleLoginSuccess} />
            </main>
        ) : (
            // --- B. SHOW MAIN APPLICATION DASHBOARD (If currentUser is set) ---
            <>
                <main className="main-content">
                    {/* The existing upload, loading, error, and results sections go here */}
                    
                    {/* 1. UPLOAD SECTION (Moved from original block) */}
                    {!result && !loading && !error && (
                        <section className="upload-section">
                            {/* Update H2 to greet the logged-in user (e.g., 'Admin') */}
                            <h2>Welcome, {currentUser.split('@')[0]}! Upload Retinal Image for Analysis</h2>
                            <p>
                                Our AI system analyzes retinal fundus images to detect and classify diabetic retinopathy stages using <strong>DenseNet-169</strong>.
                            </p>
                            <ul>
                                <li>✓ 5-Stage Classification</li>
                                <li>✓ AI-Powered Analysis</li>
                                <li>✓ Instant Results</li>
                            </ul>
                            <ImageUpload
                                onLoading={() => setLoading(true)}
                                onPrediction={handlePrediction} 
                                onError={handleError}
                                onReset={handleReset} 
                            />
                        </section>
                    )}

                    {/* 2. LOADING STATE */}
                    {loading && (
                        <section className="loading-section">
                            <h3>🔍 Analyzing retinal image...</h3>
                            <p>This may take a few seconds.</p>
                        </section>
                    )}

                    {/* 3. ERROR STATE */}
                    {error && (
                        <section className="error-section">
                            <h3>⚠️ Error Occurred</h3>
                            <p>{error}</p>
                            <button onClick={handleReset} className="btn-retry">Try Again</button>
                        </section>
                    )}

                    {/* 4. RESULTS SECTION */}
                    {result && !loading && (
                        <Results result={result} onReset={handleReset} />
                    )}
                </main>
                
                {/* HISTORY TABLE (Moved from original block) */}
                {!result && !loading && <HistoryTable />}
            </>
        )}
        {/* 🛑 END OF CONDITIONAL RENDERING BLOCK 🛑 */}


        <footer className="footer">
            <p>© 2025 AI-Powered Detection and Classification of Diabetic Retinopathy</p>
            <small>
                ⚕️ <strong>Medical Disclaimer:</strong> This tool is for research and educational purposes only. Results should not replace professional medical diagnosis. Always consult with qualified healthcare professionals.
            </small>
        </footer>
    </div>
);
}

export default App;
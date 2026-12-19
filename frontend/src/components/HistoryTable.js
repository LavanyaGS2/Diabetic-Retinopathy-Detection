// frontend/src/components/HistoryTable.js

import React, { useState, useEffect } from 'react';
import '../styles/History.css'; // Use the minimal CSS provided previously

function HistoryTable() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        // Fetch data from the new Flask endpoint
        const response = await fetch('/history');
        const data = await response.json();

        if (response.ok) {
          setHistory(data.history);
          setError(null);
        } else {
          setError(data.error || 'Failed to fetch history.');
        }
      } catch (err) {
        setError('Network error: Could not connect to server.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []); 

  if (loading) return <div className="history-section-loader">Loading prediction history...</div>;
  if (error) return <div className="history-section-error">⚠️ Error loading history: {error}</div>;

  return (
    <section className="history-section">
      <h3>Recent Analysis History</h3>
      {history.length === 0 ? (
        <p>Run your first prediction to start logging results.</p>
      ) : (
        <table className="history-table">
          <thead>
            <tr>
              <th>Time (Local)</th>
              <th>Filename</th>
              <th>Prediction</th>
              <th>Confidence</th>
              <th>Severity</th>
            </tr>
          </thead>
          <tbody>
            {history.slice(0, 10).map((item, index) => ( // Display up to 10 entries
              <tr key={index}>
                {/* Format the ISO timestamp to local time */}
                <td>{new Date(item.timestamp).toLocaleString('en-IN', {
                    dateStyle: 'short', 
                    timeStyle: 'short', 
                    hour12: true
                })}</td>
                <td>{item.filename}</td>
                <td><strong>{item.prediction_class}</strong></td>
                <td>{Math.round(parseFloat(item.confidence) * 10000) / 100}%</td>
                <td>{item.severity_level}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default HistoryTable;
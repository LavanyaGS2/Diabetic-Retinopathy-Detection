import React from 'react';
import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';
import '../styles/Results.css'
function Results({ result, onReset }) {
  // Destructuring confirmed correct (prediction, severity, metadata exist at top level)
  const { prediction, severity, metadata } = result;

  // Safely access properties, using optional chaining (?.) and fallback (|| {})
  const predictionClass = prediction?.class || 'Unknown';
  const predictionConfidence = prediction?.confidence || 0;
  const probabilities = prediction?.probabilities || {};
  const severityLevel = severity?.level || 'Unknown';
  const severityDescription = severity?.description || 'N/A';
  const severityRecommendation = severity?.recommendation || 'N/A';
  const metadataFilename = metadata?.filename || 'N/A';
  const metadataSize = metadata?.size || 0;
  const metadataTimestamp = metadata?.timestamp; // Leave timestamp as is for formatting

  const getSeverityIcon = () => {
    // Use the safely accessed level
    switch (severityLevel) {
      case 'None':
        return <CheckCircle color="#4CAF50" size={28} />;
      case 'Mild':
        return <Info color="#FFC107" size={28} />;
      case 'Severe':
      case 'Very Severe':
        return <AlertTriangle color="#FF9800" size={28} />;
      case 'Proliferative':
        return <AlertCircle color="#F44336" size={28} />;
      default:
        return <Info color="#9E9E9E" size={28} />;
    }
  };

  const probabilitiesArray = Object.entries(probabilities).sort(
    (a, b) => b[1] - a[1]
  );

  const COLORS = {
    'No_DR': '#4CAF50',
    'Mild': '#FFC107',
    'Severe': '#FF9800',
    'High_Severe': '#FF5722',
    'Proliferative_DR': '#F44336',
  };

  return (
    <div className="results-container">
      <div className="results-header">
        <h2>🩺 Analysis Complete</h2>
        <button className="btn-reset" onClick={onReset}>
          📤 New Analysis
        </button>
      </div>

      {/* Detected Condition */}
      <section className="results-card main-result">
        <div className="result-icon">{getSeverityIcon()}</div>
        <div className="result-info">
          <h3>Detected Condition</h3>
          <p className="condition">{predictionClass.replace(/_/g, ' ')}</p>
          <p className="confidence">
            Confidence: <strong>{(predictionConfidence * 100).toFixed(1)}%</strong>
          </p>
        </div>
      </section>

      {/* Severity Info */}
      <section className="results-card severity-info">
        <h3>🔍 Severity Level</h3>
        <p className="severity-level"><strong>{severityLevel}</strong></p>
        <p className="severity-desc">{severityDescription}</p>
      </section>

      {/* Medical Recommendation */}
      <section className="results-card recommendation">
        <h3>⚕️ Medical Recommendation</h3>
        <p>{severityRecommendation}</p>
        <div className="disclaimer">
          <strong>Important Notice:</strong><br />
This AI analysis should be reviewed by a qualified ophthalmologist.Do not use this result as the sole basis for treatment decisions.
        </div>
      </section>

      {/* Probability Bars */}
<section className="results-card probabilities">
  <h3>📊 Class Probabilities</h3>
  <div className="probabilities-grid">
    {probabilitiesArray.map(([className, probability]) => (
      <div key={className} className="prob-bar">
        <span>{className.replace(/_/g, ' ')}</span>
        <div className="bar-container">
          <div
            className="bar-fill"
            style={{
              width: `${(probability * 100).toFixed(1)}%`,
              backgroundColor: COLORS[className] || '#ccc',
            }}
          ></div>
        </div>
        <span>{(probability * 100).toFixed(1)}%</span>
      </div>
    ))}
  </div>
</section>


      {/* Metadata */}
      <section className="results-card metadata">
        <h3>📋 Analysis Details</h3>
        <ul>
          <li><strong>File Name:</strong> {metadataFilename}</li>
          <li><strong>File Size:</strong> {(metadataSize / 1024).toFixed(2)} KB</li>
          <li><strong>Analysis Time:</strong> {metadataTimestamp ? new Date(metadataTimestamp).toLocaleString() : 'N/A'}</li>
          <li><strong>AI Model:</strong> DenseNet-169</li>
        </ul>
      </section>


    </div>
  );
}

export default Results;
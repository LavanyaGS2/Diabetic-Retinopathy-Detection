import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import api from '../services/api';
import '../styles/ImageUpload.css';

function ImageUpload({ onPrediction, onError, onLoading, onReset }) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        onError('File size must be less than 10MB');
        return;
      }

      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // In frontend/src/components/ImageUpload.js

const handleUpload = async () => {
    if (!selectedImage) {
        onError('Please select an image first');
        return;
    }

    onLoading(true);
    if (onError) onError(null); 

    try {
        const result = await api.predictImage(selectedImage);
        
        // This is the CRITICAL call. If successful, onPrediction is called,
        // which then calls setLoading(false) in App.js.
        if (onPrediction && typeof onPrediction === 'function') {
            onPrediction(result); 
        } else {
            // Handle scenario where parent failed to provide the handler
            console.error("Missing prop: 'onPrediction' is not a function.");
            onError('Application error: Missing result handler.');
            onLoading(false); // Manually stop loading if state flow is broken
        }

    } catch (error) {
        // If API call fails (e.g., server down, network error)
        onError(error.message || 'Failed to analyze image');
        onLoading(false); // MUST turn loading off on error
    }
};

// ... (rest of the ImageUpload component code)

  const handleReset = () => {
    setSelectedImage(null);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onReset();
  };

  return (
    <div className="image-upload">
      {!preview ? (
        <div
          className="upload-area"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={40} />
          <p>Click to Upload Retinal Image</p>
          <p className="subtext">Supports: JPG, JPEG, PNG (Max 10MB)</p>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleImageSelect}
            style={{ display: 'none' }}
          />
        </div>
      ) : (
        <div className="preview-area">
          <div className="preview-header">
            <ImageIcon size={24} />
            <div className="file-info">
              <p>{selectedImage.name}</p>
              <small>{(selectedImage.size / 1024).toFixed(2)} KB</small>
            </div>
            <button onClick={handleReset} className="remove-btn">
              <X size={20} />
            </button>
          </div>

          <div className="image-preview">
            <img src={preview} alt="Preview" />
          </div>

          <button onClick={handleUpload} className="analyze-btn">
            Analyze Image
          </button>
        </div>
      )}
    </div>
  );
}

export default ImageUpload;
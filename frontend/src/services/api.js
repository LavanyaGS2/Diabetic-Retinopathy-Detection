import axios from 'axios';

// Determine API URL based on environment
const API_BASE_URL = process.env.REACT_APP_API_URL || 
                     (process.env.NODE_ENV === 'production' 
                       ? '/api' 
                       : 'http://localhost:3001/api');

console.log('API Base URL:', API_BASE_URL);

const api = {
  /**
   * Predict diabetic retinopathy from uploaded image
   * @param {File} imageFile - The image file to analyze
   * @returns {Promise} - Prediction results
   */
  async predictImage(imageFile) {
    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      console.log('Sending prediction request...');
      console.log('File:', imageFile.name, 'Size:', imageFile.size);

      const response = await axios.post(`${API_BASE_URL}/predict`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000, // 30 seconds
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          console.log('Upload progress:', percentCompleted + '%');
        }
      });

      console.log('Prediction successful:', response.data);

      if (response.data.success) {
        return response.data;
      } else {
        throw new Error(response.data.error || 'Prediction failed');
      }
    } catch (error) {
      console.error('API Error:', error);
      
      if (error.response) {
        // Server responded with error
        const errorMsg = error.response.data?.error || 'Server error occurred';
        throw new Error(errorMsg);
      } else if (error.request) {
        // No response received
        throw new Error('Cannot connect to server. Please ensure the backend is running on port 3001.');
      } else {
        // Request setup error
        throw new Error(error.message || 'Failed to send request');
      }
    }
  },

  /**
   * Check health status of backend services
   * @returns {Promise} - Health status
   */
  async checkHealth() {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`, {
        timeout: 5000
      });
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw new Error('Backend health check failed');
    }
  }
};

export default api;
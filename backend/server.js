const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;
const FLASK_URL = process.env.FLASK_URL || 'http://localhost:5000';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from React build
const buildPath = path.join(__dirname, '../frontend/build');
if (fs.existsSync(buildPath)) {
    app.use(express.static(buildPath));
    console.log('✓ Serving React build from:', buildPath);
} else {
    console.log('⚠ React build not found. Run: cd frontend && npm run build');
}

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only JPEG and PNG allowed.'));
        }
    }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        const response = await axios.get(`${FLASK_URL}/health`, {
            timeout: 5000
        });
        res.json({
            status: 'healthy',
            backend: 'ok',
            ml_service: response.data,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Health check failed:', error.message);
        res.status(503).json({
            status: 'unhealthy',
            backend: 'ok',
            ml_service: 'error',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Prediction endpoint
app.post('/api/predict', upload.single('image'), async (req, res) => {
    console.log('\n--- New Prediction Request ---');
    
    try {
        // Validate file upload
        if (!req.file) {
            console.log('❌ No file uploaded');
            return res.status(400).json({
                success: false,
                error: 'No image file provided'
            });
        }

        console.log(`📁 File received: ${req.file.originalname}`);
        console.log(`📊 Size: ${(req.file.size / 1024).toFixed(2)} KB`);
        console.log(`🎨 Type: ${req.file.mimetype}`);

        // Create form data for Flask
        const FormData = require('form-data');
        const formData = new FormData();
        formData.append('image', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype
        });

        console.log('🚀 Forwarding to Flask ML service...');

        // Forward to Flask ML service
        const response = await axios.post(`${FLASK_URL}/predict`, formData, {
            headers: {
                ...formData.getHeaders(),
            },
            timeout: 30000, // 30 seconds
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });

        console.log('✅ Prediction successful');
        console.log(`📈 Result: ${response.data.prediction.class}`);

        // Add metadata
        const result = {
            ...response.data,
            metadata: {
                filename: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype,
                timestamp: new Date().toISOString()
            }
        };

        res.json(result);

    } catch (error) {
        console.error('❌ Prediction error:', error.message);
        
        if (error.code === 'ECONNREFUSED') {
            return res.status(503).json({
                success: false,
                error: 'ML service unavailable. Please ensure Flask server is running on port 5000.'
            });
        }

        if (error.response) {
            return res.status(error.response.status).json({
                success: false,
                error: error.response.data.error || 'Prediction failed'
            });
        }

        res.status(500).json({
            success: false,
            error: error.message || 'Internal server error'
        });
    }
});

// Serve React app for all other routes (must be last)
app.get('*', (req, res) => {
    if (fs.existsSync(buildPath)) {
        res.sendFile(path.join(buildPath, 'index.html'));
    } else {
        res.status(404).send('React build not found. Please run: cd frontend && npm run build');
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        success: false,
        error: error.message
    });
});

// Start server
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 DR Detection Backend Server');
    console.log('='.repeat(60));
    console.log(`✓ Node.js server running on port ${PORT}`);
    console.log(`✓ API endpoint: http://localhost:${PORT}/api`);
    console.log(`✓ Flask ML service: ${FLASK_URL}`);
    console.log(`✓ Health check: http://localhost:${PORT}/api/health`);
    console.log('='.repeat(60) + '\n');
});
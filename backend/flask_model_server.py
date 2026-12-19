from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from tensorflow import keras
import numpy as np
import cv2
from PIL import Image
import io
import os
import bcrypt

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# Configuration
import os
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models', 'model_densenet169.h5')
CLASS_NAMES = ['No_DR', 'Mild', 'Severe', 'High_Severe', 'Proliferative_DR']
IMG_SIZE = 224

# Global model variable
model = None

def load_model():
    """Load the trained model"""
    global model
    try:
        if not os.path.exists(MODEL_PATH):
            print(f"❌ Model file not found at {MODEL_PATH}")
            print("Please ensure model_densenet169.h5 is in the models/ directory")
            return False
        
        model = keras.models.load_model(MODEL_PATH, compile=False)
        model.compile(
            optimizer='adam',
            loss='sparse_categorical_crossentropy',
            metrics=['accuracy']
        )
        print("✅ Model loaded successfully!")
        print(f"Model input shape: {model.input_shape}")
        return True
    except Exception as e:
        print(f"❌ Error loading model: {str(e)}")
        return False

# --- User Management CSV Setup ---
USER_CSV_FILE_PATH = 'users.csv'
USER_CSV_HEADERS = ['email', 'hashed_password'] 

# --- Helper Functions ---

def load_users():
    """Loads all user data from the CSV file, keyed by email."""
    if not os.path.exists(USER_CSV_FILE_PATH):
        return {}
    
    users = {}
    with open(USER_CSV_FILE_PATH, 'r', newline='') as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Stores email as key and hashed_password as value
            users[row['email']] = row['hashed_password']
    return users

def save_new_user(email, password_hash):
    """Saves a new user (email and hash) to the CSV file."""
    file_exists = os.path.exists(USER_CSV_FILE_PATH)
    
    new_user = {'email': email, 'hashed_password': password_hash}
    
    try:
        with open(USER_CSV_FILE_PATH, 'a', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=USER_CSV_HEADERS)
            
            if not file_exists or os.path.getsize(USER_CSV_FILE_PATH) == 0:
                writer.writeheader()
            
            writer.writerow(new_user)
        return True
    except Exception as e:
        print(f"Error saving user to CSV: {e}")
        return False




    
def apply_clahe(image):
    """Apply CLAHE preprocessing"""
    try:
        if len(image.shape) == 2:  # Grayscale
            image = cv2.cvtColor(image, cv2.COLOR_GRAY2RGB)
        
        lab = cv2.cvtColor(image, cv2.COLOR_RGB2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        l = clahe.apply(l)
        enhanced = cv2.cvtColor(cv2.merge([l, a, b]), cv2.COLOR_LAB2RGB)
        return enhanced
    except Exception as e:
        print(f"CLAHE error: {str(e)}")
        return image

def preprocess_image(image_bytes):
    """Preprocess image for model prediction"""
    try:
        # Convert bytes to PIL Image
        image = Image.open(io.BytesIO(image_bytes))
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Convert to numpy array
        image = np.array(image)
        
        # Resize
        image = cv2.resize(image, (IMG_SIZE, IMG_SIZE))
        
        # Apply CLAHE
        image = apply_clahe(image)
        
        # Normalize to [0, 1]
        image = image.astype(np.float32) / 255.0
        
        # Add batch dimension
        image = np.expand_dims(image, axis=0)
        
        return image
    except Exception as e:
        raise Exception(f"Image preprocessing failed: {str(e)}")

def get_severity_info(predicted_class):
    """Get detailed information about the predicted class"""
    severity_data = {
        'No_DR': {
            'level': 'None',
            'color': '#4CAF50',
            'description': 'No signs of diabetic retinopathy detected.',
            'recommendation': 'Continue regular eye examinations annually. Maintain good diabetes control.'
        },
        'Mild': {
            'level': 'Mild',
            'color': '#FFC107',
            'description': 'Mild non-proliferative diabetic retinopathy (NPDR) detected. Early changes in retinal blood vessels.',
            'recommendation': 'Schedule follow-up examination in 6-12 months. Monitor blood sugar levels closely.'
        },
        'Severe': {
            'level': 'Severe',
            'color': '#FF9800',
            'description': 'Severe non-proliferative diabetic retinopathy detected. Significant retinal damage present.',
            'recommendation': 'Immediate consultation with a retinal specialist required within 2-4 weeks.'
        },
        'High_Severe': {
            'level': 'Very Severe',
            'color': '#FF5722',
            'description': 'Very severe non-proliferative diabetic retinopathy detected. High risk of progression.',
            'recommendation': 'URGENT: Consult retinal specialist within 1-2 weeks. Treatment may be necessary.'
        },
        'Proliferative_DR': {
            'level': 'Proliferative',
            'color': '#F44336',
            'description': 'Proliferative diabetic retinopathy (PDR) detected. New abnormal blood vessels growing.',
            'recommendation': 'EMERGENCY: Immediate treatment required to prevent severe vision loss. Contact ophthalmologist today.'
        }
    }
    
    return severity_data.get(predicted_class, severity_data['No_DR'])

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'success': False, 'error': 'Missing email or password'}), 400

    users = load_users()
    if email in users:
        return jsonify({'success': False, 'error': 'This email is already registered'}), 409 # Conflict

    # Hash the password (CRUCIAL)
    hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    if save_new_user(email, hashed_password):
        # Successfully registered, prompt them to log in
        return jsonify({'success': True, 'message': 'Registration successful. Please log in.'}), 201
    else:
        return jsonify({'success': False, 'error': 'Internal server error during save'}), 500


# --- Login Endpoint (Updated to use email) ---
@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'success': False, 'error': 'Missing email or password'}), 400

    users = load_users()
    
    if email not in users:
        return jsonify({'success': False, 'error': 'Invalid email or password'}), 401

    # Check the submitted password against the hash
    hashed_password_from_csv = users[email].encode('utf-8')
    
    if bcrypt.checkpw(password.encode('utf-8'), hashed_password_from_csv):
        return jsonify({'success': True, 'message': 'Login successful', 'email': email}), 200
    else:
        return jsonify({'success': False, 'error': 'Invalid email or password'}), 401


app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'model_path': MODEL_PATH if model is not None else 'Not loaded'
    }), 200

import csv
import os
import numpy as np
from datetime import datetime
from flask import jsonify, request # Assuming Flask imports

# --- CSV LOGGING FUNCTION (Must be defined before the predict route) ---

def log_prediction_to_csv_simple(prediction_data, csv_file_path='analysis_history.csv'):
    """Logs prediction results to a CSV file."""
    
    CSV_HEADERS = [
        'timestamp', 
        'filename', 
        'prediction_class', 
        'confidence', 
        'severity_level', 
        'model'
    ]

    try:
        # Extract data from the prediction_data dictionary
        data_row = {
            'timestamp': prediction_data.get('metadata', {}).get('timestamp', datetime.now().isoformat()),
            'filename': prediction_data.get('metadata', {}).get('filename', 'unknown_file'),
            'prediction_class': prediction_data['prediction']['class'],
            'confidence': prediction_data['prediction']['confidence'],
            'severity_level': prediction_data['severity']['level'],
            'model': 'DenseNet-169' # Ensure this matches your model
        }

        file_exists = os.path.exists(csv_file_path)

        # Open file and write
        with open(csv_file_path, 'a', newline='', encoding='utf-8') as csvfile:
            writer = csv.DictWriter(csvfile, fieldnames=CSV_HEADERS)
            
            if not file_exists:
                writer.writeheader()  # Write headers only once
            
            writer.writerow(data_row)
            print(f"Prediction logged successfully to {csv_file_path}")
            
    except Exception as e:
        print(f"Error logging to CSV: {e}")
CSV_FILE_PATH = 'analysis_history.csv'
@app.route('/history', methods=['GET'])
def get_history():
    """Reads the CSV file and returns history data as JSON."""
    
    if not os.path.exists(CSV_FILE_PATH):
        # Return an empty list if no history exists yet
        return jsonify({'history': []}), 200

    history_data = []
    
    try:
        with open(CSV_FILE_PATH, 'r', newline='', encoding='utf-8') as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                history_data.append(row)

        # Reverse the list so the newest result appears first
        history_data.reverse() 
        
        return jsonify({'history': history_data}), 200
        
    except Exception as e:
        print(f"Error reading history CSV: {e}")
        return jsonify({'error': 'Failed to load history data'}), 500
@app.route('/predict', methods=['POST'])
def predict():
    """Prediction endpoint"""
    try:
        # Check if model is loaded
        if model is None:
            return jsonify({
                'success': False,
                'error': 'Model not loaded. Please check server logs.'
            }), 500
        
        # Check if image is in request
        if 'image' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No image file provided in request'
            }), 400
        
        image_file = request.files['image']
        
        # Check if file is empty
        if image_file.filename == '':
            return jsonify({
                'success': False,
                'error': 'Empty filename'
            }), 400
        
        # Store metadata before reading bytes (filename)
        original_filename = image_file.filename
        
        # Read image bytes
        image_bytes = image_file.read()
        
        if len(image_bytes) == 0:
            return jsonify({
                'success': False,
                'error': 'Empty file uploaded'
            }), 400
        
        # Timestamp for both metadata and logging
        analysis_timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        print(f"Processing image: {original_filename}, Size: {len(image_bytes)} bytes")
        
        # Preprocess image
        processed_image = preprocess_image(image_bytes)
        print(f"Preprocessed shape: {processed_image.shape}")
        
        # Make prediction
        predictions = model.predict(processed_image, verbose=0)
        predicted_class_idx = int(np.argmax(predictions[0]))
        confidence = float(predictions[0][predicted_class_idx])
        predicted_class_name = CLASS_NAMES[predicted_class_idx]
        
        print(f"Prediction: {predicted_class_name} ({confidence:.2%})")
        
        # Get all class probabilities
        class_probabilities = {
            CLASS_NAMES[i]: float(predictions[0][i])
            for i in range(len(CLASS_NAMES))
        }
        
        # Get severity information
        severity_info = get_severity_info(predicted_class_name)
        
        # 💡 Construct the final result structure, including metadata for frontend and logging
        final_result = {
            'success': True,
            'prediction': {
                'class': predicted_class_name,
                'confidence': confidence,
                'probabilities': class_probabilities
            },
            'severity': severity_info,
            'metadata': {
                'filename': original_filename,
                'size': len(image_bytes),
                'timestamp': analysis_timestamp,
                'mimetype': image_file.content_type if image_file.content_type else 'unknown/type'
            }
        }
        
        # 🚀 STEP 1: LOG THE RESULT TO CSV
        log_prediction_to_csv_simple(final_result)
        
        # 🚀 STEP 2: RETURN THE RESULT TO FRONTEND
        return jsonify(final_result), 200
    
    except Exception as e:
        print(f"Prediction error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': f'Prediction failed: {str(e)}'
        }), 500

if __name__ == '__main__':
    print("="*60)
    print("Starting Flask ML Server")
    print("="*60)
    
    # Load model on startup
    if load_model():
        print("\n✅ Server ready to accept requests")
        print("Listening on http://0.0.0.0:5000")
        print("="*60)
        app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
    else:
        print("\n❌ Failed to start server - Model loading failed")
        print("Please check that model_densenet169.h5 exists in ./models/")
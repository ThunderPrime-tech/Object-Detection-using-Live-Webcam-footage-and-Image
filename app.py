from flask import Flask, render_template, request, jsonify
from ultralytics import YOLO
import cv2
import numpy as np
import base64

app = Flask(__name__)

model = YOLO("yolov8n.pt")


@app.route('/')
def home():
    return render_template('index.html')


@app.route('/api/detect-image', methods=['POST'])
def detect_image():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400

    file = request.files['file']
    image_bytes = file.read()

    nparr = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    results = model(frame)
    annotated = results[0].plot()

    _, buffer = cv2.imencode('.jpg', annotated)
    img_base64 = base64.b64encode(buffer).decode('utf-8')

    return jsonify({
        'image': f'data:image/jpeg;base64,{img_base64}'
    })


@app.route('/api/detect-live', methods=['POST'])
def detect_live():
    data = request.get_json()

    if not data or 'image' not in data:
        return jsonify({'error': 'No image received'}), 400

    data_url = data['image']

    # Remove header
    encoded = data_url.split(',')[1]
    image_data = base64.b64decode(encoded)

    nparr = np.frombuffer(image_data, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    results = model(frame)
    annotated = results[0].plot()
    print(annotated)

    # Encode result back to browser
    _, buffer = cv2.imencode('.jpg', annotated)
    img_base64 = base64.b64encode(buffer).decode('utf-8')

    return jsonify({
        'image': f'data:image/jpeg;base64,{img_base64}'
    })


if __name__ == '__main__':
    app.run(debug=True)
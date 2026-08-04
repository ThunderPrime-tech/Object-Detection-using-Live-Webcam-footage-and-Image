const imageInput = document.getElementById('imageInput');
const detectImageBtn = document.getElementById('detectImageBtn');
const sourceImage = document.getElementById('sourceImage');
const resultImage = document.getElementById('resultImage');
const imageStatus = document.getElementById('imageStatus');

const webcamStatus = document.getElementById('webcamStatus');
const startWebcamBtn = document.getElementById('startWebcamBtn');
const stopWebcamBtn = document.getElementById('stopWebcamBtn');
const webcamVideo = document.getElementById('webcam');
const liveResult = document.getElementById('liveResult');

let stream = null;
let detectionLoop = null;

// ---------- IMAGE PREVIEW ----------
imageInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        sourceImage.src = e.target.result;
        sourceImage.hidden = false;
        resultImage.hidden = true;
        imageStatus.textContent = 'Image ready for detection.';
    };
    reader.readAsDataURL(file);
});


// ---------- IMAGE DETECTION ----------
detectImageBtn.addEventListener('click', async () => {
    const file = imageInput.files[0];

    if (!file) {
        imageStatus.textContent = 'Please select an image first.';
        return;
    }

    imageStatus.textContent = 'Detecting objects...';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/api/detect-image', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Detection failed');
        }

        resultImage.src = data.image;
        resultImage.hidden = false;
        imageStatus.textContent = 'Objects detected successfully.';
    } catch (error) {
        console.error(error);
        imageStatus.textContent = error.message;
    }
});


// ---------- START WEBCAM ----------
async function startWebcam() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();

const cameras = devices.filter(d => d.kind === "videoinput");

// Find the integrated webcam
const laptopCamera = cameras.find(cam =>
    cam.label.toLowerCase().includes("integrated") ||
    cam.label.toLowerCase().includes("webcam") ||
    cam.label.toLowerCase().includes("hd")
);

stream = await navigator.mediaDevices.getUserMedia({
    video: laptopCamera
        ? { deviceId: { exact: laptopCamera.deviceId } }
        : true,
    audio: false
});
            
        

        webcamVideo.srcObject = stream;

        // Wait until video is ready
        await new Promise(resolve => {
            webcamVideo.onloadedmetadata = resolve;
        });

        await webcamVideo.play();

        webcamStatus.textContent = 'Webcam started. Detecting live objects...';

        if (detectionLoop) clearInterval(detectionLoop);

        detectionLoop = setInterval(detectFromWebcam, 500);

    } catch (error) {
        console.error(error);
        webcamStatus.textContent = 'Cannot access webcam. Allow camera permission.';
    }
}


// ---------- STOP WEBCAM ----------
function stopWebcam() {
    if (detectionLoop) {
        clearInterval(detectionLoop);
        detectionLoop = null;
    }

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    webcamVideo.srcObject = null;
    liveResult.hidden = true;
    webcamStatus.textContent = 'Webcam is off.';
}


// ---------- LIVE DETECTION ----------
const canvas = document.createElement('canvas');
const context = canvas.getContext('2d');

async function detectFromWebcam() {
    if (!stream) return;

    canvas.width = webcamVideo.videoWidth;
    canvas.height = webcamVideo.videoHeight;

    context.drawImage(webcamVideo, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);

    try {
        const response = await fetch('/api/detect-live', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ image: dataUrl })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Live detection failed');
        }

        liveResult.src = data.image;
        liveResult.hidden = false;

    } catch (error) {
        console.error(error);
        webcamStatus.textContent = 'Live detection error.';
    }
}


// ---------- BUTTONS ----------
startWebcamBtn.addEventListener('click', startWebcam);
stopWebcamBtn.addEventListener('click', stopWebcam);
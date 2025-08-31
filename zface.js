
  // ------- Configuration -------
  const MODEL_URL = './zmodel'; // <--- recommended: download models into a folder named "models" next to this file
  // If you don't want to self-host, you can change MODEL_URL to a URL that hosts the models,
  // but serving them locally is easiest and more reliable.

  const video = document.getElementById('video');
  const stat = document.getElementById('stat');
  const exprEl = document.getElementById('expr');
  const startBtn = document.getElementById('startBtn');
  const stopBtn  = document.getElementById('stopBtn');

  let stream = null;
  let detectInterval = null;

  async function startCamera() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      stat.textContent = 'Camera error: ' + err.message;
      throw err;
    }
  }

  async function loadModels() {
    stat.textContent = 'Loading models… (this may take a few seconds)';
    // You need these models:
    //  - face_detector (tiny_face_detector or ssd_mobilenetv1) - tiny is lightweight
    //  - face_expression_model
    // We'll load tiny_face_detector + expression model
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    stat.textContent = 'Models loaded.';
  }

  // Map face-api expressions to robot behaviours
  function applyExpressionToRobot(dominant) {
    const mouth = document.getElementById('mouth');
    const eyeL  = document.getElementById('eyeL');
    const eyeR  = document.getElementById('eyeR');
    const pupilL = document.getElementById('pupilL');
    const pupilR = document.getElementById('pupilR');

    exprEl.textContent = dominant;

    // default neutral
    let eyeRx = 12, eyeRy = 8;
    let mouthPath = "M60,120 Q100,128 140,120"; // neutral slight curve
    let pupilOffsetY = 0;
    let pupilScale = 1;

    switch(dominant) {
      case 'happy':
        mouthPath = "M60,115 Q100,145 140,115"; // big smile (upwards)
        eyeRx = 20; eyeRy = 6; // eyes narrower
        pupilOffsetY = -3;
        break;
      case 'sad':
        mouthPath = "M60,125 Q100,105 140,125"; // frown
        eyeRx = 16; eyeRy = 10;
        pupilOffsetY = 2;
        break;
      case 'surprised':
        // round mouth
        mouthPath = "M95,110 Q100,140 105,110 Z";
        eyeRx = 10; eyeRy = 10;
        pupilScale = 1.6;
        break;
      case 'angry':
        mouthPath = "M70,125 Q100,120 130,125"; // thin tense
        eyeRx = 20; eyeRy = 6;
        pupilOffsetY = -2;
        break;
      case 'fearful':
      case 'disgusted':
      case 'neutral':
      default:
        // keep defaults
        break;
    }

    // apply to SVG
    eyeL.setAttribute('rx', eyeRx);
    eyeL.setAttribute('ry', eyeRy);
    eyeR.setAttribute('rx', eyeRx);
    eyeR.setAttribute('ry', eyeRy);

    // pupils move a bit vertically for expression
    pupilL.setAttribute('cy', 70 + pupilOffsetY);
    pupilR.setAttribute('cy', 70 + pupilOffsetY);
    pupilL.setAttribute('r', 5 * pupilScale);
    pupilR.setAttribute('r', 5 * pupilScale);

    // mouth path
    mouth.setAttribute('d', mouthPath);
  }

  async function detectLoop() {
    if (video.paused || video.ended) return;
    // tinyFaceDetector options
    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });

    const result = await faceapi.detectSingleFace(video, options).withFaceExpressions();
    if (result && result.expressions) {
      // find dominant expression
      const expressions = result.expressions;
      let dominant = 'neutral';
      let max = 0;
      for (const [k,v] of Object.entries(expressions)) {
        if (v > max) { max = v; dominant = k; }
      }
      applyExpressionToRobot(dominant);
      stat.textContent = 'Face found (confidence: ' + (result.detection.score.toFixed(2)) + ')';
    } else {
      stat.textContent = 'No face detected';
      applyExpressionToRobot('neutral');
    }
  }

  async function start() {
    startBtn.disabled = true;
    try {
      await loadModels();
    } catch (err) {
      stat.textContent = 'Model load failed: ' + err.message;
      startBtn.disabled = false;
      return;
    }

    try {
      await startCamera();
    } catch (err) {
      startBtn.disabled = false;
      return;
    }

    // run detection repeatedly
    detectInterval = setInterval(detectLoop, 180); // ~5-6 fps - tweak to taste
    stopBtn.disabled = false;
  }

  function stop() {
    startBtn.disabled = false;
    stopBtn.disabled = true;
    clearInterval(detectInterval);
    detectInterval = null;
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    video.srcObject = null;
    stat.textContent = 'Stopped';
    applyExpressionToRobot('neutral');
  }

  // Buttons
  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);

  // Auto-start attempt (optional) — commented to avoid surprising behavior
  // start();

  // Helpful note for users
  console.log('Mirror  ready. Click Start, allow camera, make expressions.');

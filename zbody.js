
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  video.srcObject = stream;
  return new Promise(resolve => video.onloadedmetadata = () => resolve(video));
}

async function main() {
  await setupCamera();
  video.play();

  const detector = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet);

  async function detectPose() {
    const poses = await detector.estimatePoses(video);
    ctx.clearRect(0,0,canvas.width,canvas.height);

    if (poses.length > 0) {
      const k = {};
      poses[0].keypoints.forEach(p => { k[p.name] = p; });

      // ===== DRAW ROBOT BODY =====
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#0ff";
      ctx.fillStyle = "#0ff";

      // --- Head ---
      if (k.nose) {
        ctx.beginPath();
        ctx.arc(k.nose.x, k.nose.y-30, 30, 0, Math.PI*2);
        ctx.fillStyle = "#333"; // metallic head
        ctx.fill();
        ctx.stroke();

        // Eyes
        ctx.fillStyle = "#f00";
        ctx.beginPath();
        ctx.arc(k.nose.x-10, k.nose.y-35, 6, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(k.nose.x+10, k.nose.y-35, 6, 0, Math.PI*2);
        ctx.fill();

        // Mouth (robot slit)
        ctx.strokeStyle = "#0f0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(k.nose.x-12, k.nose.y-20);
        ctx.lineTo(k.nose.x+12, k.nose.y-20);
        ctx.stroke();
      }

      // --- Torso ---
      if (k.left_shoulder && k.right_shoulder && k.left_hip && k.right_hip) {
        const topY = (k.left_shoulder.y + k.right_shoulder.y) / 2;
        const bottomY = (k.left_hip.y + k.right_hip.y) / 2;
        ctx.fillStyle = "#555"; // metallic torso
        ctx.fillRect(k.left_shoulder.x, topY, k.right_shoulder.x - k.left_shoulder.x, bottomY - topY);
        ctx.strokeStyle = "#0ff";
        ctx.strokeRect(k.left_shoulder.x, topY, k.right_shoulder.x - k.left_shoulder.x, bottomY - topY);
      }

      // --- Limbs (robot arms/legs) ---
      function drawLimb(a, b) {
        if (a && b) {
          ctx.strokeStyle = "#0ff";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          // Joint (circular)
          ctx.fillStyle = "#ff0";
          ctx.beginPath();
          ctx.arc(b.x, b.y, 8, 0, Math.PI*2);
          ctx.fill();
        }
      }

      // Arms
      drawLimb(k.left_shoulder, k.left_elbow);
      drawLimb(k.left_elbow, k.left_wrist);
      drawLimb(k.right_shoulder, k.right_elbow);
      drawLimb(k.right_elbow, k.right_wrist);

      // Legs
      drawLimb(k.left_hip, k.left_knee);
      drawLimb(k.left_knee, k.left_ankle);
      drawLimb(k.right_hip, k.right_knee);
      drawLimb(k.right_knee, k.right_ankle);
    }

    requestAnimationFrame(detectPose);
  }

  detectPose();
}

main();

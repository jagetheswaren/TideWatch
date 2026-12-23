# Webcam AI Skill

Purpose: Optional camera-based input that feeds the unified GameInput stream.

Procedures:
1. WebcamProvider requests camera (facingMode environment, 320x240); on denial/failure -> log warning, set status unavailable, game stays playable.
2. Motion-energy detector: downsample grayscale 40x30, compare to previous frame, compute motion magnitude + left/right bias.
3. Map motion to gestures: high motion -> paddle (move_forward); biased -> lean_left/lean_right; cooldown 900ms between gestures.
4. Emit `GameInput { source: 'webcam', action, value, timestamp }` into useWorldStore.
5. MediaPipe Pose Landmarker can replace the motion detector later; interface stays the same.

Commands:
- Set `VITE_WEBCAM_ENABLED=true` to enable; otherwise disabled by default.
- Deny camera permission -> verify game still playable with keyboard.

Acceptance criteria:
- Camera off/denied -> game fully playable.
- Camera on -> motion maps to game actions without blocking the loop.

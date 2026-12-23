# Mobile Controller Skill

Purpose: Phone becomes a wireless game controller via QR/pairing token + Socket.IO.

Procedures:
1. Backend serves `/controller` (public/controller.html) and Socket.IO on port 5000.
2. Web game host creates a session; displays pairing token (6 chars).
3. Mobile opens /controller, enters token, joins session via Socket.IO.
4. Mobile reads DeviceMotionEvent (gyro gamma -> tilt_left/tilt_right) and touch buttons (SOS, Select, Float, Paddle).
5. Mobile emits `GameInput { source: 'mobile', ... }`; host applies through InputManager.
6. Connection loss -> mobile shows "Disconnected"; host continues with keyboard.

Commands:
- Backend: `npm run dev` (port 5000).
- Mobile page: http://localhost:5000/controller.
- Pair: host shows token; mobile enters it.

Acceptance criteria:
- Mobile pairs via token; button press appears as host message within ~200ms.
- Mobile disconnects -> host continues normally.

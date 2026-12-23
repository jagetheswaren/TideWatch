/*
 * TideWatch Rescue Beacon — ESP32 firmware (optional hardware).
 *
 * Hardware wiring:
 *   GPIO 2  -> Status LED (blue)
 *   GPIO 4  -> Beacon LED strip / red LED
 *   GPIO 5  -> Buzzer (active buzzer)
 *   GPIO 18 -> Physical SOS button (pull-up, button to GND)
 *
 * Serial protocol (115200 baud):
 *   Incoming  (laptop -> ESP32):
 *     SOS        -> acknowledge
 *     LED:zone:color:intensity -> set beacon
 *     BUZZ:1:freq -> buzzer on
 *     BUZZ:0:freq -> buzzer off
 *     VIB:1 / VIB:0 -> vibration ack
 *   Outgoing  (ESP32 -> laptop):
 *     SOS:PRESSED  -> when physical SOS button pressed
 *
 * Upload via Arduino IDE / PlatformIO. Board: ESP32 Dev Module.
 */

#include <Arduino.h>

const int STATUS_LED = 2;
const int BEACON_LED = 4;
const int BUZZER = 5;
const int SOS_BUTTON = 18;

bool buzzerActive = false;
int buzzerFreq = 1000;
unsigned long lastBuzzToggle = 0;
bool beaconState = false;
unsigned long lastBeaconToggle = 0;

void setBeacon(bool on) {
  digitalWrite(BEACON_LED, on ? HIGH : LOW);
  beaconState = on;
}

void setBuzzer(bool on, int freq) {
  buzzerActive = on;
  buzzerFreq = freq;
  if (on) tone(BUZZER, freq);
  else noTone(BUZZER);
}

void setup() {
  pinMode(STATUS_LED, OUTPUT);
  pinMode(BEACON_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(SOS_BUTTON, INPUT_PULLUP);

  Serial.begin(115200);
  Serial.println("TideWatch Beacon ready");

  // Power-on self-test blink
  digitalWrite(STATUS_LED, HIGH);
  delay(200);
  digitalWrite(STATUS_LED, LOW);
}

void loop() {
  // Status LED heartbeat
  static unsigned long lastHb = 0;
  if (millis() - lastHb > 600) {
    digitalWrite(STATUS_LED, !digitalRead(STATUS_LED));
    lastHb = millis();
  }

  // Beacon flashing when game indicates rescue active (LED zone "beacon" red)
  // Handled via serial commands; here we just sustain the last set state.

  // Buzzer tone toggling for audible alert while active
  if (buzzerActive && millis() - lastBuzzToggle > (1000000 / buzzerFreq) / 2) {
    // tone() handles oscillation; nothing needed here
    lastBuzzToggle = millis();
  }

  // SOS button (active low due to INPUT_PULLUP), debounced
  static bool lastBtn = HIGH;
  static unsigned long lastBtnTime = 0;
  bool btn = digitalRead(SOS_BUTTON);
  if (btn != lastBtn && millis() - lastBtnTime > 50) {
    lastBtn = btn;
    lastBtnTime = millis();
    if (btn == LOW) {
      Serial.println("SOS:PRESSED");
      // Flash beacon + beep locally as feedback
      for (int i = 0; i < 3; i++) {
        digitalWrite(BEACON_LED, HIGH);
        tone(BUZZER, 1500);
        delay(150);
        digitalWrite(BEACON_LED, LOW);
        noTone(BUZZER);
        delay(150);
      }
    }
  }

  // Serial command handling
  while (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd.startsWith("SOS")) {
      Serial.println("ACK:SOS");
      setBuzzer(true, 2000);
      delay(300);
      setBuzzer(false, 0);
    } else if (cmd.startsWith("LED:")) {
      // LED:zone:color:intensity
      int idx1 = cmd.indexOf(':', 4);
      int idx2 = cmd.indexOf(':', idx1 + 1);
      if (idx1 > 0 && idx2 > 0) {
        String zone = cmd.substring(4, idx1);
        String color = cmd.substring(idx2 + 1, cmd.lastIndexOf(':'));
        String inten = cmd.substring(cmd.lastIndexOf(':') + 1);
        int level = inten.toInt();
        if (zone == "beacon" && color == "red") {
          analogWrite(BEACON_LED, constrain(level, 0, 255));
        }
        Serial.println("ACK:LED");
      }
    } else if (cmd.startsWith("BUZZ:")) {
      // BUZZ:1:freq or BUZZ:0:freq
      int idx1 = cmd.indexOf(':', 5);
      int idx2 = cmd.indexOf(':', idx1 + 1);
      if (idx1 > 0 && idx2 > 0) {
        int on = cmd.substring(5, idx1).toInt();
        int freq = cmd.substring(idx2 + 1).toInt();
        setBuzzer(on == 1, freq);
        Serial.println("ACK:BUZZ");
      }
    } else if (cmd.startsWith("VIB:")) {
      Serial.println("ACK:VIB");
    }
  }
}

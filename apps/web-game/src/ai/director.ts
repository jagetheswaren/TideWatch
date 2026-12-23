/**
 * AIDirector — local, deterministic game intelligence.
 *
 * Layer 1 (real-time, local): adaptive difficulty & scenario rules.
 * Layer 3 (generative, optional): Gemini for educational safety explanations.
 *
 * The director NEVER blocks the game loop. Gemini calls are fire-and-forget
 * and their results fall back cleanly to reviewed safety tips.
 */

import { useWorldStore } from '../simulation/useWorldStore';
import type { NPC, Mission } from '@tidewatch/shared-types';

const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_ENDPOINT = GEMINI_KEY
  ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`
  : null;

const FALLBACK_TIP =
  'If caught in a rip current, stay calm, float, and swim parallel to the shore until you escape the pull.';

export interface DirectorSuggestion {
  waveHeight?: number;
  waveFrequency?: number;
  windSpeed?: number;
  weather?: 'clear' | 'cloudy' | 'rain' | 'storm';
  explanation?: string;
  reason: string;
}

export function computeAdaptiveSuggestion(
  playerHealth: number,
  npcs: NPC[],
  currentWaveHeight: number,
  currentWindSpeed: number
): DirectorSuggestion | null {
  const struggling = npcs.filter((n) => n.state === 'struggling' && !n.rescued).length;
  const rescued = npcs.filter((n) => n.rescued).length;

  if (struggling >= 2 && playerHealth < 0.5) {
    return {
      waveHeight: Math.max(0.4, currentWaveHeight - 0.5),
      windSpeed: Math.max(0, currentWindSpeed - 2),
      reason: 'Multiple swimmers in danger and low health — reducing wave intensity.'
    };
  }
  if (struggling === 0 && rescued > 0 && currentWaveHeight < 2) {
    return {
      waveHeight: Math.min(2.5, currentWaveHeight + 0.3),
      windSpeed: Math.min(8, currentWindSpeed + 1),
      reason: 'Rescues going well — slightly increasing wave challenge.'
    };
  }
  return null;
}

export class AIDirector {
  private lastAdjustment = 0;
  private readonly ADJUST_INTERVAL_MS = 8000;

  update(_dt: number, playerHealth: number, npcs: NPC[], _mission: Mission | null) {
    const now = Date.now();
    if (now - this.lastAdjustment < this.ADJUST_INTERVAL_MS) return;
    this.lastAdjustment = now;

    const s = useWorldStore.getState();
    const suggestion = computeAdaptiveSuggestion(
      playerHealth,
      npcs,
      s.worldState.ocean.waveHeight,
      s.worldState.weather.windSpeed
    );
    if (suggestion) this.applySuggestion(suggestion);
  }

  private applySuggestion(s: DirectorSuggestion) {
    const store = useWorldStore.getState();
    if (s.waveHeight !== undefined) {
      store.setOcean(
        s.waveHeight,
        s.waveFrequency ?? store.worldState.ocean.waveFrequency,
        store.worldState.ocean.currentStrength
      );
    }
    if (s.windSpeed !== undefined) store.setWind(s.windSpeed);
    if (s.weather) store.setWeather(s.weather, store.worldState.weather.intensity);
    store.addMessage(`AI Director: ${s.reason}`);
    if (s.explanation) store.addMessage(`Safety: ${s.explanation}`);
  }

  async generateSafetyTip(context: { mission?: Mission; npcs: NPC[]; waves: number; weather: string }): Promise<string> {
    if (!GEMINI_ENDPOINT) return FALLBACK_TIP;

    try {
      const prompt = `You are a beach-safety educator. Give ONE short, accurate safety tip (1-2 sentences) based on this rescue context: ${JSON.stringify(context)}. Do not invent rescue procedures.`;
      const resp = await fetch(GEMINI_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 80, temperature: 0.5 }
        })
      });
      if (!resp.ok) throw new Error(`Gemini ${resp.status}`);
      const data = await resp.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || FALLBACK_TIP;
    } catch (err) {
      console.warn('[TideWatch] Gemini unavailable, using local tip:', err);
      return FALLBACK_TIP;
    }
  }

  async onMissionEnd(mission: Mission | null, npcs: NPC[]) {
    if (!mission) return;
    const rescued = npcs.filter((n) => n.rescued).length;
    const total = mission.swimmerIds.length;
    const s = useWorldStore.getState();
    const tip = await this.generateSafetyTip({
      mission,
      npcs,
      waves: s.worldState.ocean.waveHeight,
      weather: s.worldState.weather.type
    });
    s.addMessage(`Mission ${mission.status}. Rescued ${rescued}/${total}.`);
    s.addMessage(`AI Safety Tip: ${tip}`);
  }
}

export const aiDirector = new AIDirector();

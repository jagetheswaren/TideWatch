/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SOCKET_URL?: string;
  readonly VITE_APP_URL?: string;
  readonly VITE_GAME_ASSET_BASE_URL?: string;
  readonly VITE_WEBCAM_ENABLED?: string;
  readonly VITE_GEMINI_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

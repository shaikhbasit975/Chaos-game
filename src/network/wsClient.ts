import { PROTOCOL_VERSION } from '../engine/deckConfig';
import type { ClientToServerMsg, ServerToClientMsg } from './protocol';

export type WsStatus = 'disconnected' | 'connecting' | 'connected';

const SERVER_URL_STORAGE_KEY = 'chaos_server_url';

export function isNativeRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  };
  if (w.Capacitor?.isNativePlatform?.()) return true;
  if (w.Capacitor?.getPlatform && w.Capacitor.getPlatform() !== 'web') return true;
  // Capacitor Android WebView serves from https://localhost (no port)
  if (
    window.location.hostname === 'localhost' &&
    !window.location.port &&
    window.location.protocol === 'https:'
  ) {
    return true;
  }
  return false;
}

export function getEnvServerUrl(): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return (env?.VITE_SERVER_URL ?? '').trim().replace(/\/$/, '');
  } catch {
    return '';
  }
}

export function getSavedServerUrl(): string {
  try {
    return (localStorage.getItem(SERVER_URL_STORAGE_KEY) ?? '').trim().replace(/\/$/, '');
  } catch {
    return '';
  }
}

export function setSavedServerUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/$/, '');
    if (clean) localStorage.setItem(SERVER_URL_STORAGE_KEY, clean);
    else localStorage.removeItem(SERVER_URL_STORAGE_KEY);
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeHttpBase(rawInput: string): string {
  const raw = rawInput.trim().replace(/\/$/, '');
  if (!raw) return '';
  const withoutWsPath = raw.replace(/\/ws$/i, '');
  if (withoutWsPath.startsWith('http://') || withoutWsPath.startsWith('https://')) {
    return withoutWsPath;
  }
  if (withoutWsPath.startsWith('wss://')) {
    return `https://${withoutWsPath.slice(6)}`;
  }
  if (withoutWsPath.startsWith('ws://')) {
    return `http://${withoutWsPath.slice(5)}`;
  }
  // If user typed a raw IP / LAN host (e.g. 192.168.1.5:3000), use http://
  const isIpOrLocal =
    /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(withoutWsPath) ||
    /^localhost(:\d+)?$/i.test(withoutWsPath);
  return `${isIpOrLocal ? 'http://' : 'https://'}${withoutWsPath}`;
}

export class ChaosWsClient {
  private ws: WebSocket | null = null;
  private status: WsStatus = 'disconnected';
  private listeners = new Set<(msg: ServerToClientMsg) => void>();
  private statusListeners = new Set<(status: WsStatus) => void>();
  private heartbeatTimer: number | null = null;
  private customUrl: string | null = null;

  onMessage(cb: (msg: ServerToClientMsg) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  onStatus(cb: (status: WsStatus) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  private setStatus(next: WsStatus): void {
    this.status = next;
    for (const cb of this.statusListeners) cb(next);
  }

  getConfiguredBaseUrl(overrideBaseUrl?: string): string {
    const candidate = (
      overrideBaseUrl ??
      this.customUrl ??
      getSavedServerUrl() ??
      ''
    ).trim();
    if (candidate) return normalizeHttpBase(candidate);
    const envUrl = getEnvServerUrl();
    if (envUrl) return normalizeHttpBase(envUrl);
    return '';
  }

  resolveHttpBaseUrl(overrideBaseUrl?: string): string {
    const configured = this.getConfiguredBaseUrl(overrideBaseUrl);
    if (configured) return configured;
    if (isNativeRuntime()) return '';
    return typeof window !== 'undefined' ? window.location.origin : '';
  }

  private resolveWsUrl(overrideBaseUrl?: string): string {
    const configured = this.getConfiguredBaseUrl(overrideBaseUrl);
    if (configured) {
      if (configured.startsWith('https://')) {
        return `wss://${configured.slice(8)}/ws`;
      }
      if (configured.startsWith('http://')) {
        return `ws://${configured.slice(7)}/ws`;
      }
    }
    if (isNativeRuntime()) {
      return '';
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect(overrideBaseUrl?: string): Promise<void> {
    if (overrideBaseUrl !== undefined) {
      const clean = overrideBaseUrl.trim();
      this.customUrl = clean || null;
      if (clean) setSavedServerUrl(clean);
    }
    const targetUrl = this.resolveWsUrl(overrideBaseUrl);
    if (!targetUrl) {
      this.setStatus('disconnected');
      return Promise.reject(
        new Error(
          'Enter your Multiplayer Server Address first (e.g. http://192.168.x.x:3000 or your live server URL). Or play Bot Battle offline!',
        ),
      );
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.ws.url === targetUrl) {
      return Promise.resolve();
    }
    this.disconnect();
    this.setStatus('connecting');

    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(targetUrl);
        this.ws = ws;

        const timeout = window.setTimeout(() => {
          if (ws.readyState !== WebSocket.OPEN) {
            ws.close();
            this.setStatus('disconnected');
            reject(
              new Error(
                'Could not reach host server. Check the Server Address and Wi-Fi network, or play Bot Battle offline.',
              ),
            );
          }
        }, 7000);

        ws.onopen = () => {
          window.clearTimeout(timeout);
          this.setStatus('connected');
          this.startHeartbeat();
          resolve();
        };

        ws.onmessage = (ev) => {
          try {
            const parsed = JSON.parse(String(ev.data)) as ServerToClientMsg;
            for (const cb of this.listeners) cb(parsed);
          } catch {
            // Ignore malformed packets
          }
        };

        ws.onerror = () => {
          window.clearTimeout(timeout);
          this.setStatus('disconnected');
          reject(
            new Error(
              'Connection failed. Verify the Server Address and make sure both phones are on the same network.',
            ),
          );
        };

        ws.onclose = () => {
          window.clearTimeout(timeout);
          this.stopHeartbeat();
          if (this.ws === ws) {
            this.ws = null;
            this.setStatus('disconnected');
          }
        };
      } catch (err) {
        this.setStatus('disconnected');
        reject(err);
      }
    });
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      this.send({ type: 'ping', ts: Date.now() });
    }, 15000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  send(msg: ClientToServerMsg): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  reconnectSession(code: string, playerId: string, sessionToken: string): void {
    this.send({
      type: 'reconnect',
      code,
      playerId,
      sessionToken,
      protocolVersion: PROTOCOL_VERSION,
    });
  }

  disconnect(): void {
    this.stopHeartbeat();
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.close();
    }
    this.setStatus('disconnected');
  }
}

export const wsClient = new ChaosWsClient();

export function makeActionId(): string {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

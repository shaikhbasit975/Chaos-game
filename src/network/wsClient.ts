import { PROTOCOL_VERSION } from '../engine/deckConfig';
import type { ClientToServerMsg, ServerToClientMsg } from './protocol';

export type WsStatus = 'disconnected' | 'connecting' | 'connected';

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

  private resolveWsUrl(overrideBaseUrl?: string): string {
    const raw = (overrideBaseUrl ?? this.customUrl ?? '').trim();
    if (raw) {
      if (raw.startsWith('ws://') || raw.startsWith('wss://')) {
        return raw.endsWith('/ws') ? raw : `${raw.replace(/\/$/, '')}/ws`;
      }
      if (raw.startsWith('http://') || raw.startsWith('https://')) {
        const wsProto = raw.startsWith('https://') ? 'wss://' : 'ws://';
        const host = raw.replace(/^https?:\/\//, '').replace(/\/$/, '');
        return `${wsProto}${host}/ws`;
      }
      return `ws://${raw.replace(/\/$/, '')}/ws`;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect(overrideBaseUrl?: string): Promise<void> {
    if (overrideBaseUrl !== undefined) {
      this.customUrl = overrideBaseUrl || null;
    }
    const targetUrl = this.resolveWsUrl();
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
            reject(new Error('Could not reach host server. Check address and network.'));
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
          reject(new Error('Connection failed. Verify host address or Wi-Fi network.'));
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

import type {
  GameActionMessage,
  LobbyRoomView,
  PlayerProfile,
  PlayableColor,
  PublicRoomListing,
  QuickEmoteEvent,
  RoomSettings,
  ClientGameView,
} from './typesExport';

export type { GameActionMessage };

export type ClientToServerMsg =
  | {
      type: 'create_room';
      settings: RoomSettings;
      profile: PlayerProfile;
      protocolVersion: number;
    }
  | {
      type: 'join_room';
      code: string;
      pin?: string;
      profile: PlayerProfile;
      protocolVersion: number;
    }
  | {
      type: 'reconnect';
      code: string;
      playerId: string;
      sessionToken: string;
      protocolVersion: number;
    }
  | { type: 'leave_room' }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'kick_player'; targetPlayerId: string }
  | { type: 'toggle_team'; targetPlayerId: string }
  | { type: 'add_bot' }
  | { type: 'remove_bot'; botId: string }
  | { type: 'start_match' }
  | { type: 'rematch' }
  | { type: 'send_emote'; emoteId: string }
  | { type: 'game_action'; action: GameActionMessage }
  | { type: 'ping'; ts: number };

export type ServerToClientMsg =
  | {
      type: 'session_joined';
      code: string;
      playerId: string;
      sessionToken: string;
      lobby: LobbyRoomView;
      game: ClientGameView | null;
      serverNow?: number;
    }
  | { type: 'lobby_update'; lobby: LobbyRoomView }
  | { type: 'game_state'; game: ClientGameView; serverNow?: number }
  | { type: 'emote'; emote: QuickEmoteEvent }
  | { type: 'error'; message: string; code?: string }
  | { type: 'kicked'; message: string }
  | { type: 'rooms_list'; rooms: PublicRoomListing[] }
  | { type: 'pong'; ts: number };

export interface PlayActionPayload {
  kind: 'play';
  cardId: string;
  chosenColor?: PlayableColor;
  targetPlayerId?: string;
  passBombToId?: string;
  actionId: string;
}

export interface RespondActionPayload {
  kind: 'respond';
  response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost';
  cardId?: string;
  chosenColor?: PlayableColor;
  actionId: string;
}

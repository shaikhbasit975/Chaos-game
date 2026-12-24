import type {
  ClientGameView,
  LobbyRoomView,
  PlayableColor,
  PlayerProfile,
  PublicRoomListing,
  QuickEmoteEvent,
  RoomSettings,
} from '../engine/types';

export type {
  ClientGameView,
  LobbyRoomView,
  PlayableColor,
  PlayerProfile,
  PublicRoomListing,
  QuickEmoteEvent,
  RoomSettings,
};

export type GameActionMessage =
  | {
      kind: 'play';
      cardId: string;
      chosenColor?: PlayableColor;
      targetPlayerId?: string;
      passBombToId?: string;
      actionId: string;
    }
  | { kind: 'draw'; actionId: string }
  | { kind: 'pass'; actionId: string }
  | {
      kind: 'respond';
      response: 'accept' | 'stack' | 'shield' | 'mirror' | 'ghost';
      cardId?: string;
      chosenColor?: PlayableColor;
      actionId: string;
    }
  | { kind: 'call_chaos' }
  | { kind: 'catch_chaos'; targetId: string };

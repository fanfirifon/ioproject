import Peer, { DataConnection } from 'peerjs';
import { Player } from '../entities/Player';
import { RemotePlayer } from '../entities/RemotePlayer';

export interface PacketState {
  type: 'state';
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  rotation: number;
  vx: number;
  vy: number;
  health: number;
  maxHealth: number;
  level: number;
  classId: string;
  stats: any;
}

export interface PacketShoot {
  type: 'shoot';
  ownerId: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  penetration: number;
  size: number;
  color: string;
  isPropulsion: boolean;
}

export interface PacketKill {
  type: 'kill';
  killer: string;
  victim: string;
  killerColor: string;
}

export type NetworkPacket = PacketState | PacketShoot | PacketKill;

export class NetworkManager {
  public peer: Peer | null = null;
  public myPeerId: string = '';
  public connections: Map<string, DataConnection> = new Map();
  public remotePlayers: Map<string, RemotePlayer> = new Map();
  private broadcastChannel: BroadcastChannel | null = null;

  private lastBroadcastTime: number = 0;
  private readonly BROADCAST_INTERVAL_MS = 45; // ~22 Hz ağ güncellemesi
  public isConnected: boolean = false;
  public onKillReceived?: (killer: string, victim: string, killerColor: string) => void;

  constructor() {
    this.initBroadcastChannel();
    this.initPeerJS();
  }

  // 1. Yerel / Aynı Cihaz Sekmeler Arası Ağ (Sıfır gecikme & anında test)
  private initBroadcastChannel(): void {
    try {
      this.broadcastChannel = new BroadcastChannel('survio_multiplayer_room');
      this.broadcastChannel.onmessage = (e: MessageEvent<NetworkPacket>) => {
        this.handlePacket(e.data);
      };
    } catch {
      // BroadcastChannel desteklenmiyorsa yoksay
    }
  }

  // 2. Global İnternet Üzeri WebRTC Çok Oyunculu Ağ (PeerJS Cloud)
  private initPeerJS(): void {
    try {
      // Rastgele 6 basamaklı benzersiz oyuncu peer ID'si
      const randomSuffix = Math.floor(100000 + Math.random() * 900000);
      const peerId = `survio_${randomSuffix}`;

      this.peer = new Peer(peerId, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });

      this.peer.on('open', (id) => {
        this.myPeerId = id;
        this.isConnected = true;
        this.discoverLobbyPeers();
      });

      this.peer.on('connection', (conn) => {
        this.setupConnection(conn);
      });

      this.peer.on('error', (_err) => {
        // Sessiz hata yakalama (Fallback olarak BroadcastChannel ve Botlar çalışır)
      });
    } catch {
      // Ignore
    }
  }

  private discoverLobbyPeers(): void {
    if (!this.peer) return;

    // Sabit oda aralıklarını tara ve otomatik bağlan
    const lobbyIds = ['survio_hub_1', 'survio_hub_2', 'survio_hub_3'];
    for (const hubId of lobbyIds) {
      if (hubId !== this.myPeerId) {
        const conn = this.peer.connect(hubId, { reliable: false });
        this.setupConnection(conn);
      }
    }
  }

  private setupConnection(conn: DataConnection): void {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
    });

    conn.on('data', (data: any) => {
      this.handlePacket(data as NetworkPacket);
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      this.remotePlayers.delete(conn.peer);
    });

    conn.on('error', () => {
      this.connections.delete(conn.peer);
    });
  }

  private handlePacket(packet: NetworkPacket): void {
    if (!packet || typeof packet !== 'object') return;

    if (packet.type === 'state') {
      if (packet.id === this.myPeerId) return;

      let remote = this.remotePlayers.get(packet.id);
      if (!remote) {
        remote = new RemotePlayer(packet.id, packet.x, packet.y, packet.name, packet.color);
        this.remotePlayers.set(packet.id, remote);
      }

      remote.updateNetworkState(
        packet.x,
        packet.y,
        packet.rotation,
        packet.vx,
        packet.vy,
        packet.health,
        packet.maxHealth,
        packet.level,
        packet.classId,
        packet.stats
      );
    } else if (packet.type === 'kill') {
      if (this.onKillReceived) {
        this.onKillReceived(packet.killer, packet.victim, packet.killerColor);
      }
    }
  }

  // Yerel Oyuncu Durumunu Ağa Gönder
  public broadcastPlayerState(player: Player): void {
    if (!player.active) return;
    const now = performance.now();
    if (now - this.lastBroadcastTime < this.BROADCAST_INTERVAL_MS) return;
    this.lastBroadcastTime = now;

    const packet: PacketState = {
      type: 'state',
      id: this.myPeerId || player.id,
      name: player.name,
      color: player.color,
      x: Math.round(player.x),
      y: Math.round(player.y),
      rotation: Number(player.rotation.toFixed(3)),
      vx: Math.round(player.vx),
      vy: Math.round(player.vy),
      health: Math.round(player.health),
      maxHealth: Math.round(player.maxHealth),
      level: player.level,
      classId: player.currentClass.id,
      stats: player.stats,
    };

    // 1. BroadcastChannel ile gönder
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(packet);
      } catch {}
    }

    // 2. WebRTC PeerJS bağlantılarına gönder
    this.connections.forEach(conn => {
      if (conn.open) {
        try {
          conn.send(packet);
        } catch {}
      }
    });
  }

  public broadcastKill(killer: string, victim: string, killerColor: string): void {
    const packet: PacketKill = {
      type: 'kill',
      killer,
      victim,
      killerColor,
    };

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(packet);
      } catch {}
    }

    this.connections.forEach(conn => {
      if (conn.open) {
        try {
          conn.send(packet);
        } catch {}
      }
    });
  }

  public update(dt: number): void {
    // Uzak oyuncuları güncelle ve zaman aşımına uğrayanları temizle
    this.remotePlayers.forEach((player, id) => {
      if (!player.active) {
        this.remotePlayers.delete(id);
      } else {
        player.update(dt);
      }
    });
  }

  public getActiveRemotePlayers(): RemotePlayer[] {
    const list: RemotePlayer[] = [];
    this.remotePlayers.forEach(p => {
      if (p.active) list.push(p);
    });
    return list;
  }

  /**
   * Dinamik Bot Dengeleme Sayısı:
   * Toplam oda kapasitesi 18'dir.
   * Gerçek oyuncu sayısı arttıkça bot sayısı otomatik olarak azalır.
   * Gerçek oyuncu sayısı azaldıkça bot sayısı otomatik olarak artar.
   */
  public getDynamicTargetBotCount(): number {
    const totalOnlinePlayers = this.remotePlayers.size + 1; // Kendimiz + Diğer Çevrimiçi Oyuncular
    const TOTAL_ROOM_CAPACITY = 18;
    return Math.max(2, TOTAL_ROOM_CAPACITY - totalOnlinePlayers);
  }
}

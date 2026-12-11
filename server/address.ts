// Works out the address phones on the same Wi-Fi use to reach this laptop,
// and builds the join URL the QR code encodes.

import { networkInterfaces } from "node:os";
import type { RoomCode } from "../shared/messages";
import { DEFAULT_PORT } from "./port";

/** Name fragments of virtual or irrelevant adapters that may also hold private addresses. */
const SKIPPED_NAME_PARTS = [
  "vethernet",
  "wsl",
  "virtualbox",
  "vmware",
  "docker",
  "hyper-v",
  "loopback",
  "bluetooth",
];

/** Lower is better: 192.168.x.x, then 10.x.x.x, then 172.16-31.x.x, then anything else. */
function rank(address: string): number {
  if (address.startsWith("192.168.")) return 0;
  if (address.startsWith("10.")) return 1;
  if (address.startsWith("172.")) {
    const second = Number(address.split(".")[1]);
    if (second >= 16 && second <= 31) return 2;
  }
  return 3;
}

/** The best address in the list by `rank`, keeping the first on ties. */
function best(addresses: string[]): string | undefined {
  let chosen: string | undefined;
  for (const address of addresses) {
    if (chosen === undefined || rank(address) < rank(chosen)) chosen = address;
  }
  return chosen;
}

/** The laptop's LAN IPv4 address, e.g. "192.168.1.20". Falls back to "localhost" if none is found. */
export function localAddress(): string {
  const preferred: string[] = [];
  const all: string[] = [];

  for (const [name, infos] of Object.entries(networkInterfaces())) {
    if (infos === undefined) continue;
    const lowerName = name.toLowerCase();
    const skipped = SKIPPED_NAME_PARTS.some((part) => lowerName.includes(part));

    for (const info of infos) {
      if (info.family !== "IPv4") continue;
      if (info.internal) continue;
      if (info.address.startsWith("127.") || info.address.startsWith("169.254.")) continue;

      all.push(info.address);
      if (!skipped) preferred.push(info.address);
    }
  }

  return best(preferred) ?? best(all) ?? "localhost";
}

/** e.g. joinUrl("192.168.1.20", 3000, "KTRB") === "http://192.168.1.20:3000/play?room=KTRB" */
export function joinUrl(host: string, port: number, roomCode: RoomCode): string {
  return `http://${host}:${port}/play?room=${encodeURIComponent(roomCode)}`;
}

/** The port the server is actually listening on. Set once by `startServer`. */
let listeningPort = DEFAULT_PORT;

/** Call once the server listens, with the port it really got (not 0). */
export function setListeningPort(port: number): void {
  listeningPort = port;
}

/** The join URL for a room, on this laptop's LAN address and the port the server listens on. */
export function roomJoinUrl(roomCode: RoomCode): string {
  return joinUrl(localAddress(), listeningPort, roomCode);
}

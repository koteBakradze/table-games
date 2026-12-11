// Test helpers for the WebSocket seam: a real server on a spare port, and a client that
// does only what a real big screen or phone can do: send client messages and read
// server messages.

import { WS_PATH, type ClientMessage, type ServerMessage, type ServerMessageOf } from "../shared/messages";
import { startServer } from "./serve";

/** How long `next` waits for a message before failing the test. */
const WAIT_MS = 2000;

export type TestServer = { port: number; stop: () => void };

/** Starts the real server on a port the system picks, so it can run next to one on 3000. */
export function startTestServer(): TestServer {
  const server = startServer(0);
  const port = server.port;
  if (port === undefined) throw new Error("The server did not report its port");
  return { port, stop: () => void server.stop(true) };
}

function isServerMessage(value: unknown): value is ServerMessage {
  return typeof value === "object" && value !== null && "type" in value && typeof value.type === "string";
}

type Waiter = { type: ServerMessage["type"]; resolve: (message: ServerMessage) => void };

/**
 * One WebSocket connection. Every message received is queued in arrival order; `next(type)`
 * takes the oldest queued message of that type and leaves the others queued.
 */
export class TestClient {
  /** Every message received so far, in arrival order, whether or not `next` has taken it. */
  readonly received: ServerMessage[] = [];
  private readonly queue: ServerMessage[] = [];
  private readonly waiters: Waiter[] = [];

  private constructor(private readonly socket: WebSocket) {
    socket.addEventListener("message", (event) => this.receive(event.data));
  }

  /** Opens a connection to the server's WebSocket path on `port`. */
  static async connect(port: number): Promise<TestClient> {
    const socket = new WebSocket(`ws://localhost:${port}${WS_PATH}`);
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener("open", () => resolve(), { once: true });
      socket.addEventListener("error", () => reject(new Error("Could not connect")), { once: true });
    });
    return new TestClient(socket);
  }

  send(message: ClientMessage): void {
    this.socket.send(JSON.stringify(message));
  }

  /** The oldest queued message of this type, waiting for one if none is queued yet. */
  next<T extends ServerMessage["type"]>(type: T): Promise<ServerMessageOf<T>> {
    const index = this.queue.findIndex((message) => message.type === type);
    const queued = index === -1 ? undefined : this.queue.splice(index, 1)[0];
    if (queued !== undefined) return Promise.resolve(narrow(queued, type));

    return new Promise((resolve, reject) => {
      const waiter: Waiter = {
        type,
        resolve: (message) => {
          clearTimeout(timer);
          resolve(narrow(message, type));
        },
      };
      const timer = setTimeout(() => {
        this.waiters.splice(this.waiters.indexOf(waiter), 1);
        reject(new Error(`No "${type}" message arrived within ${WAIT_MS} ms`));
      }, WAIT_MS);
      this.waiters.push(waiter);
    });
  }

  /** How many messages of this type are queued, not yet taken by `next`. */
  queued(type: ServerMessage["type"]): number {
    return this.queue.filter((message) => message.type === type).length;
  }

  /**
   * Sends text that is not a client message and waits for the `badMessage` error it gets back.
   * The server answers each socket in order, so once it resolves, everything the server sent this
   * client before has arrived. Use it only while no other error is queued.
   */
  async roundTrip(): Promise<void> {
    this.socket.send("round trip");
    const error = await this.next("error");
    if (error.code !== "badMessage") throw new Error(`Expected a badMessage error, got "${error.code}"`);
  }

  close(): void {
    this.socket.close();
  }

  private receive(data: unknown): void {
    if (typeof data !== "string") throw new Error("Expected a text frame");
    const message: unknown = JSON.parse(data);
    if (!isServerMessage(message)) throw new Error(`Not a server message: ${data}`);
    this.received.push(message);
    const index = this.waiters.findIndex((waiter) => waiter.type === message.type);
    const waiter = index === -1 ? undefined : this.waiters.splice(index, 1)[0];
    if (waiter === undefined) this.queue.push(message);
    else waiter.resolve(message);
  }
}

function narrow<T extends ServerMessage["type"]>(message: ServerMessage, type: T): ServerMessageOf<T> {
  if (message.type !== type) throw new Error(`Expected "${type}", got "${message.type}"`);
  // The check above is exactly the narrowing TypeScript cannot follow through a generic `type`.
  return message as ServerMessageOf<T>;
}

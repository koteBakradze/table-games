// The server entry point: starts the server on the port chosen at start-up (the `PORT`
// environment variable, 3000 when unset) and prints where to reach it.

import { startServer } from "./serve";
import { chosenPort } from "./port";
import { localAddress } from "./address";

const server = startServer(chosenPort(process.env.PORT));
const port = server.port;

console.log(`Host screen: http://localhost:${port}`);
console.log(
  `Same Wi-Fi address: http://${localAddress()}:${port} (phones join by scanning the QR code on the host screen)`,
);

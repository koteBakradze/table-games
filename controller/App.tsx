// The root of the phone controller: opens the connection and shows the screen for it.

import { useControllerSocket } from "./socket";
import { Join } from "./Join";

export function App() {
  const connection = useControllerSocket();
  // A later task chooses the game screens here from `connection.phase` and `connection.view`.
  return <Join connection={connection} />;
}

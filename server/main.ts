import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.ts";
import { loadInputs, parseCliArgs } from "./inputs.ts";

const options = parseCliArgs(process.argv.slice(2));
const webDir = fileURLToPath(new URL("../dist", import.meta.url)); // built by `npm run build`
const server = createApp({ ...loadInputs(options), webDir }).listen(options.port, () => {
  const { port } = server.address() as AddressInfo;
  console.log(`Resort map running at http://localhost:${port}`);
});

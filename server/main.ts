import type { AddressInfo } from "node:net";
import { createApp } from "./app.ts";
import { loadInputs, parseCliArgs } from "./inputs.ts";

const options = parseCliArgs(process.argv.slice(2));
const server = createApp(loadInputs(options)).listen(options.port, () => {
  const { port } = server.address() as AddressInfo;
  console.log(`Resort map running at http://localhost:${port}`);
});

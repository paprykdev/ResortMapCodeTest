import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.ts";
import { loadInputs, parseCliArgs } from "./inputs.ts";

const options = parseCliArgs(process.argv.slice(2));
const webDir = fileURLToPath(new URL("../dist", import.meta.url)); // built by `npm run build`
const server = createApp({ ...loadInputs(options), webDir }).listen(options.port, (error?: Error) => {
  if (error) {
    const inUse = (error as NodeJS.ErrnoException).code === "EADDRINUSE";
    console.error(inUse ? `Port ${options.port} is already in use. Try another one with --port <number>.` : error.message);
    process.exit(1);
  }
  const { port } = server.address() as AddressInfo;
  console.log(`Resort map running at http://localhost:${port}`);
});

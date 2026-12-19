import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env.API_PORT ?? 4000);
const hostname = process.env.API_HOST ?? "0.0.0.0";

const app = createApp();

serve(
  {
    fetch: app.fetch,
    port,
    hostname,
  },
  (info) => {
    console.info(`DevSamp API foundation listening on http://${info.address}:${info.port}`);
  },
);

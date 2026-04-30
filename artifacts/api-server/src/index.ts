import app from "./app";
import { autoImportIfEmpty } from "./lib/auto-import";
import { startEnrichmentCron } from "./services/listing-enrichment";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function start() {
  await autoImportIfEmpty();

  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
    startEnrichmentCron();
  });
}

start();

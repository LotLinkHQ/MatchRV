import app from "./app";
import {
  bootstrapSeedData,
  bootstrapPoulsboRV,
  bootstrapFifeRV,
  bootstrapTacomaRV,
  bootstrapRVCountry,
  bootstrapTruckCityRV,
} from "./lib/seed";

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
  if (process.env.NODE_ENV !== "production") {
    try {
      await bootstrapSeedData();
      await bootstrapPoulsboRV();
      await bootstrapFifeRV();
      await bootstrapTacomaRV();
      await bootstrapRVCountry();
      await bootstrapTruckCityRV();
    } catch (err) {
      console.error("[bootstrap] Error during seed bootstrap:", err);
    }
  }

  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

start();

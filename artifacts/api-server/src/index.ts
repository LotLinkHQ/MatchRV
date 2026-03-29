import app from "./app";
import { bootstrapOwnerAccount } from "./lib/bootstrap";
import { bootstrapSeedData, bootstrapPoulsboRV } from "./lib/seed";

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

bootstrapSeedData()
  .then(() => bootstrapPoulsboRV())
  .then(() => bootstrapOwnerAccount())
  .then(() => {
    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  });

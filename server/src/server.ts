import "dotenv/config";
import app from "./app.js";
import { startExpiryJob } from "./jobs/expire-unpaid.job.js";

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  console.log(`MerkatoHub API running at http://localhost:${port}`);
  startExpiryJob();
});
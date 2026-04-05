import "dotenv/config";
import app from "./app";

const port = Number(process.env.PORT) || 4009;

app.listen(port, () => {
  console.log(`Salon X API listening on http://localhost:${port}`);
});

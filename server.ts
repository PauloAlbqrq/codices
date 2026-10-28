import "dotenv/config";
import express from "express";
import api from "./api";

const app = express();

app.disable("x-powered-by");
app.use("/api", api);

const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  console.log(`API Codices rodando em http://localhost:${port}`);
});

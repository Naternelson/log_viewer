import cors from "cors";
import { app } from "./app";
import express from "express";
import { sClient } from "./sysuportclient";
import { apiRouter } from "./routes";

const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(apiRouter);

app.listen(PORT, () => {
    console.log("API listening on PORT:" + PORT);
});

const shutdown = () => {
    sClient.close();
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("uncaughtException", shutdown);

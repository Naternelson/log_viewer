import express from "express";
import { ionParseRouter } from "./router.api.ion-parse";
export const apiRouter = express.Router();
apiRouter.use(ionParseRouter);

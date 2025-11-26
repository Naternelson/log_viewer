import { Router, Request } from "express";
import { sClient } from "../sysuportclient";

export const listFilesRouter = Router();

type ListFilesBody = {
    botId: string;
    date?: string;
    boundaryDate?: string;
};
listFilesRouter.post("/list-files", async (req: Request<unknown, unknown, ListFilesBody>, res) => {
    const { botId } = req.body ?? {};
    let { date, boundaryDate } = req.body ?? {};
    let d: Date = new Date(date ?? "")
    let bd: Date = new Date(boundaryDate ?? "")
    if (!botId)
        return res.status(400).json({
            error: "request must have either a directory or a botId",
            botId,
        });
    if (!date) {
        d = new Date();
        bd = new Date(d.getDate() - 1);
    } else if (!boundaryDate) {
        bd = new Date(d.getDate() - 1);
    }
    const end = Number(extractDateNumber(bd));
    const cursor = Number(extractDateNumber(d));
    const direction = end > cursor ? 1 : -1;
    let split = daysBetween(d, bd);
    while (split > -1) {
        const target = new Date(d.getDate() - split)
        split += direction
    }

});

const extractDateNumber = (date: Date | string | number) => {
    const d = new Date(date);
    const yyyy = d.getUTCFullYear();
    const mm = d.getUTCMonth();
    const dd = d.getUTCDate();
    const num = `${yyyy}${mm}${dd}`;
    const HH = d.getUTCM
    return num;
};

const constructSearch = (botId: string, date: Date) => {
    const dN = extractDateNumber(date);
    const path = "/avatarlogs/ionlogs/";
    const fileName = `"bot_${botId}_${dN}_*_UTC.ion"`;
    const cmd = `find ${path} -type f -name ${fileName}`;
    return cmd;
};
type DateLike = string | number | Date;
const daysBetween = (day1: DateLike, day2: DateLike) => {
    const d1 = new Date(day1);
    const d2 = new Date(day2);
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.round((d2.valueOf() - d1.valueOf()) / msPerDay)
};

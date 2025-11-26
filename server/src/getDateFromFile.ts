import { promises as fs } from "fs";
const reg = /^bot_(?<botId>\d+?)_(?<date>\d{8}?)_(?<time>\d{6}?)_UTC\.ion$/;
export const getDateFromFile = (filename: string) => {
    const m = reg.exec(filename);
    if (!m || !m.groups) return null;
    const { botId, date, time } = m.groups!;
    const yyyy = Number(date?.slice(0, 4));
    const mm = Number(date?.slice(4, 6));
    const dd = Number(date?.slice(6, 8));

    const HH = Number(time?.slice(0, 2));
    const MM = Number(time?.slice(2, 4));
    const SS = Number(time?.slice(4, 6));

    const d = new Date(Date.UTC(yyyy, mm - 1, dd, HH, MM, SS));
    return {
        botId,
        date: d,
    };
};

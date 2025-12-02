import path from "path";
import { parseInputDate } from "./input.helper";

export type ListFileArgs = {
    bot: string;
    date: string;
    between?: string;
};

export type Precision = "second" | "minute" | "hour" | "day";

export type ParseDateResult = {
    date: Date;
    precision: Precision;
};

function buildRange(start: string, end?: string) {
    const startDate = parseInputDate(start);
    let endDate: Date;
    if (end) {
        endDate = parseInputDate(end).date;
    } else if (startDate.precision === "second") {
        endDate = new Date(startDate.date.getTime() + 999);
    } else if (startDate.precision === "minute") {
        endDate = new Date(startDate.date.getTime() + (60 * 1000 - 1));
    } else if (startDate.precision === "hour") {
        endDate = new Date(startDate.date.getTime() + 60 * 60 * 1000 - 1);
    } else {
        endDate = new Date(startDate.date.getTime() + 24 * 60 * 60 * 1000 - 1);
    }
    const s = startDate.date <= endDate ? startDate.date : endDate;
    const e = endDate >= startDate.date ? endDate : startDate.date;
    return { start: s, precision: startDate.precision, end: e };
}

// ---------- UTC helpers for folder names / ranges ----------

const getDateString = (date: Date) => {
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0"); // month 1–12
    const dd = String(date.getUTCDate()).padStart(2, "0");
    const HH = String(date.getUTCHours()).padStart(2, "0");
    const MM = String(date.getUTCMinutes()).padStart(2, "0");
    const SS = String(date.getUTCSeconds()).padStart(2, "0");

    return {
        date: `${yyyy}${mm}${dd}`, // "YYYYMMDD"
        full: `${yyyy}-${mm}-${dd}T${HH}:${MM}:${SS}`, // ISO-ish
    };
};

function* iterateDays(start: Date, end: Date) {
    const forward = start <= end;
    const first = forward ? start : end;
    const last = forward ? end : start;

    let cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate()));

    const lastStamp = Number(getDateString(last).date);

    while (Number(getDateString(cursor).date) <= lastStamp) {
        yield getDateString(cursor).date; // "YYYYMMDD"
        cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
    }
}

// ---------- Filename → UTC Date parser ----------

function parseIonFilenameToUtcDate(filePath: string, expectedBotId: string): Date | null {
    const base = path.basename(filePath); // e.g. "bot_26810_20251130_220000_UTC.ion"

    const m = /^bot_(\d+)_(\d{8})_(\d{6})_UTC\.ion$/.exec(base);
    if (!m) return null;

    const [, botId, yyyymmdd, hhmmss] = m;
    if (botId !== expectedBotId) return null;

    const year = Number(yyyymmdd.slice(0, 4));
    const month = Number(yyyymmdd.slice(4, 6)) - 1;
    const day = Number(yyyymmdd.slice(6, 8));

    const hour = Number(hhmmss.slice(0, 2));
    const minute = Number(hhmmss.slice(2, 4));
    const second = Number(hhmmss.slice(4, 6));

    // Filenames are UTC, so interpret as UTC
    return new Date(Date.UTC(year, month, day, hour, minute, second, 0));
}

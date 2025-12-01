import { CommandModule } from "yargs";
import path from "path";
import { SyssuportClient } from "./sysupport.client";

type ListFileArgs = {
    bot: string;
    date: string;
    between?: string;
};

type Precision = "second" | "minute" | "hour" | "day";

type ParseDateResult = {
    date: Date;
    precision: Precision;
};

export const listCommand: CommandModule<unknown, ListFileArgs> = {
    command: "list",
    describe: "list ion files for a given bot and time window",
    builder: (y) =>
        y
            .option("bot", {
                type: "string",
                describe: "Bot ID",
                demandOption: true,
                alias: "b",
            })
            .option("date", {
                type: "string",
                describe: "Search date/time (e.g. 2025-12-01, 2025-12-01T13, 2025-12-01T13:45:12)",
                demandOption: true,
                alias: "d",
            })
            .option("between", {
                type: "string",
                describe: "Return files between this date and the search date (same formats as --date)",
            }),
    handler: async (argv) => {
        const { bot, date, between } = argv;

        let range: { start: Date; precision: Precision; end: Date };
        try {
            range = buildRange(date, between);
        } catch (err) {
            console.error((err as Error).message);
            process.exitCode = 1;
            return;
        }

        const client = new SyssuportClient();

        // iterateDays() yields UTC "YYYYMMDD" folder names
        const dayStrings = Array.from(iterateDays(range.start, range.end));

        const commands = dayStrings.map((day) => {
            const root = `/avatarlogs/ionlogs/${day}/bot_${bot}`;
            // Just list all candidate files; we'll filter by timestamp in Node
            return (
                `if [ -d '${root}' ]; then ` +
                `find '${root}' -maxdepth 1 -type f -name 'bot_${bot}_${day}_*_UTC.ion'; ` +
                `fi`
            );
        });

        try {
            const outputs = await Promise.all(commands.map((cmd) => client.execute(cmd)));

            const allFiles = outputs
                .flatMap((s) => s.split("\n"))
                .map((s) => s.trim())
                .filter(Boolean);

            const matches: string[] = [];

            for (const filePath of allFiles) {
                const fileDate = parseIonFilenameToUtcDate(filePath, bot);
                if (!fileDate) continue;

                // range.start / range.end are instants derived from local input,
                // fileDate is an instant from UTC filename → direct comparison works
                if (fileDate >= range.start && fileDate <= range.end) {
                    matches.push(filePath);
                }
            }

            if (matches.length === 0) {
                console.log("No files found for that bot in the given time window.");
            } else {
                console.log(matches.join("\n"));
            }
        } catch (err) {
            console.error("Error running remote commands:", (err as Error).message);
            process.exitCode = 1;
        } finally {
            client.close();
        }
    },
};

// ---------- date parsing / range helpers (local input → instant range) ----------

function parseDate(input: string): ParseDateResult {
    const s = input.trim();
    const secondMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})T(\d{1,2}):(\d{2}):(\d{2})$/.exec(s);
    const minMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})T(\d{1,2}):(\d{2})$/.exec(s);
    const hourMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})T(\d{1,2})$/.exec(s);
    const dayMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);

    if (secondMatch) {
        const [_, y, m, d, hh, mm, ss] = secondMatch;
        const target = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss), 0);
        return { date: target, precision: "second" };
    }
    if (minMatch) {
        const [_, y, m, d, hh, mm] = minMatch;
        const target = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), 0, 0);
        return { date: target, precision: "minute" };
    }
    if (hourMatch) {
        const [_, y, m, d, hh] = hourMatch;
        const target = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), 0, 0, 0);
        return { date: target, precision: "hour" };
    }
    if (dayMatch) {
        const [_, y, m, d] = dayMatch;
        const target = new Date(Number(y), Number(m) - 1, Number(d), 0, 0, 0, 0);
        return { date: target, precision: "day" };
    }

    throw new Error(`Cannot parse date: "${input}"`);
}

function buildRange(start: string, end?: string) {
    const startDate = parseDate(start);
    let endDate: Date;
    if (end) {
        endDate = parseDate(end).date;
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

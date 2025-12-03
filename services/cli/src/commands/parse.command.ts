import { CommandModule } from "yargs";
import { ListFileArgs, Precision } from "../core/types.parse";
import { ION_LOG_GROUP_NAMES, IonLogGroupName, IonLogGroups } from "../references/ion.groups";
import { getBotLogList } from "../controllers/getIonList";
import { SyssuportClient } from "../core/sysupport.client";
import { buildRange } from "../core/parse.helper";
import { FileModel } from "../models/file.model";

type ParseFilesArgs = ListFileArgs & { groups: IonLogGroupName[] };

export const parseCommand: CommandModule<unknown, ParseFilesArgs> = {
    command: "parse",
    describe: "parse ion files for a given bot and time window",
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
            .option("groups", {
                type: "array",
                alias: "t",
                demandOption: true,
                description: "What kind of data do you want to collect from the logs",
                choices: ION_LOG_GROUP_NAMES,
            })
            .option("between", {
                type: "string",
                describe: "Return files between this date and the search date (same formats as --date)",
            }),
    handler: async (argv) => {
        const { bot, date, between } = argv;
        // yargs gives you (string | number)[] for array options; we know they're IonLogGroupName
        const inputGroups = (argv.groups || []) as IonLogGroupName[];

        let range: { start: Date; precision: Precision; end: Date };
        try {
            range = buildRange(date, between);
        } catch (err) {
            console.error((err as Error).message);
            process.exitCode = 1;
            return;
        }

        // Normalize groups: always include logFileMetadata once, at the front
        const groups: IonLogGroupName[] = inputGroups.includes("logFileMetadata")
            ? [...inputGroups]
            : (["logFileMetadata", ...inputGroups] as IonLogGroupName[]);

        const client = new SyssuportClient();
        client.onReady(() => {
            console.log("Connected to syssupport");
        });
        client.connect();

        try {
            const logs = (
                await getBotLogList(client, {
                    botId: bot,
                    startDate: range.start,
                    endDate: range.end,
                })
            ).map((log) => new FileModel(log));

            if (logs.length === 0) {
                console.log("No files found for that bot in the given time window.");
                return;
            }

            const records: any[] = [];
            // await getRawList(client, logs, groups);
            // return;
            for (const log of logs) {
                const record: any = {};
                console.log(`Parsing ${log.filename}`);
                const fileStart = Date.now();

                for (const g of groups) {
                    const key = IonLogGroups[g]?.key;
                    if (!key) continue;

                    const cmd = `IonParser -l None -m GetGroup -s Console --groupName ${key} -- ${log.filepath}`;
                    const start = Date.now();
                    const raw = await client.execute(cmd); // <- WAIT for each command
                    console.log(`   [${g}] took ${Date.now() - start}ms`);
                    try {
                        const data = JSON.parse(raw);
                        if (g === "logFileMetadata") {
                            log.parseMetadata(data);
                        }
                        record[g] = data;
                    } catch (e) {
                        console.error(
                            `Failed to parse JSON for group "${g}" on file "${log.filepath}":`,
                            (e as Error).message
                        );
                    }
                }
                console.log(`Finished ${log.filename} in ${Date.now() - fileStart}ms`);
                records.push(record);
            }

            console.dir(
                logs.map((log) => log.toJSON()),
                { depth: null }
            );
        } catch (err) {
            console.error((err as Error).message);
            process.exitCode = 1;
        } finally {
            client.close(); // after ALL execute() calls are done
        }
    },
};

async function getRawList(client: SyssuportClient, logs: FileModel[], groups: IonLogGroupName[]) {
    if (!logs.length) {
        console.log("No files found for that bot in the given time window");
        return;
    }

    // resultsByGroup["logFileMetadata"] = [...objects...]
    const resultsByGroup: Record<IonLogGroupName, any[]> = {} as any;

    // Build the file list once
    const fileList = logs.map((log) => log.filepath).join(" ");

    for (const g of groups) {
        const meta = IonLogGroups[g];
        const key = meta?.key;
        if (!key) {
            console.warn(`Unknown or unmapped group "${g}", skipping.`);
            continue;
        }

        const cmd = `IonParser -l None -m GetGroup -s Console --groupName ${key} -- ${fileList}`;
        const raw = await client.execute(cmd);

        const trimmed = raw.trim();
        if (!trimmed) {
            resultsByGroup[g] = [];
            continue;
        }

        const fixed = `[${trimmed.replace(/\]\s*\[/g, "],[")}]`;
        const parsed = JSON.parse(fixed);

        const flat = Array.isArray(parsed) ? parsed.flat() : parsed;
        resultsByGroup[g] = flat;
    }

    console.dir(resultsByGroup, { depth: null });
    return resultsByGroup;
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>) {
    const results: R[] = new Array(items.length);
    let index = 0;
    async function worker() {
        while (true) {
            const i = index++;
            if (i >= items.length) return;
            results[i] = await fn(items[i], i);
        }
    }
    const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());
    await Promise.all(workers);
    return results;
}

import { CommandModule } from "yargs";
import { SyssuportClient } from "../core/sysupport.client";
import { ListFileArgs, Precision } from "../core/types.parse";
import { buildRange } from "../core/parse.helper";
import { getBotLogList } from "../controllers/getIonList";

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
        client.onReady(() => {
            console.log("Connected to syssupport");
        });
        client.connect();
        try {
            const matches = await getBotLogList(client, { botId: bot, startDate: range.start, endDate: range.end });
            console.log(matches.join("\n"));
        } catch (err) {
            console.error(err.message);
        } finally {
            client.close();
        }
    },
};

import { iterateDays, parseIonFilenameToUtcDate } from "../core/parse.helper";
import { SyssuportClient } from "../core/sysupport.client";

export const getBotLogList = async (
    client: SyssuportClient,
    params: {
        botId: string;
        startDate: Date;
        endDate: Date;
    }
) => {
    const { botId, startDate, endDate } = params;
    const dayStrings = Array.from(iterateDays(startDate, endDate));
    const commands = dayStrings.map((day) => {
        const root = `/avatarlogs/ionlogs/${day}/bot_${botId}`;
        // Just list all candidate files; we'll filter by timestamp in Node
        return (
            `if [ -d '${root}' ]; then ` +
            `find '${root}' -maxdepth 1 -type f -name 'bot_${botId}_${day}_*_UTC.ion'; ` +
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
            const fileDate = parseIonFilenameToUtcDate(filePath, botId);
            if (!fileDate) continue;

            // range.start / range.end are instants derived from local input,
            // fileDate is an instant from UTC filename → direct comparison works
            if (fileDate >= startDate && fileDate <= endDate) {
                matches.push(filePath);
            }
        }
        return matches;
    } catch (err) {
        throw new Error("Error retrieving ion logs: " + (err as Error).message);
    }
};

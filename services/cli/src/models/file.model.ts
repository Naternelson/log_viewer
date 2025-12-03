import path from "path";

type IonFileMetadata = {
    startTime: Date;
    endTime: Date;
    diff: number;
    simbaVersion: string;
    level: number;
};

export class FileModel {
    readonly botId: string;
    readonly filename: string;
    readonly filepath: string;
    readonly filedate: Date;
    #metadata: IonFileMetadata | null = null;
    get startTime() {
        return this.#metadata?.startTime;
    }
    get endTime() {
        return this.#metadata?.endTime;
    }
    get simbaVersion() {
        return this.#metadata?.simbaVersion;
    }
    get level() {
        return this.#metadata?.level;
    }

    constructor(filepath: string) {
        this.filepath = filepath;
        this.filename = path.basename(filepath);
        const { botId, filedate } = this.#parseFilename(this.filename);
        this.botId = botId;
        this.filedate = filedate;
    }

    #parseFilename(filename: string) {
        const [_, botId, date, time] = filename.split("_");
        const y = Number(date.slice(0, 4));
        const m = Number(date.slice(4, 6));
        const d = Number(date.slice(6, 8));
        const h = Number(time.slice(0, 2));
        const mm = Number(time.slice(2, 4));
        const ss = Number(time.slice(4, 6));
        return { botId, filedate: new Date(Date.UTC(y, m - 1, d, h, mm, ss)) };
    }
    parseMetadata(meta: Record<any, any>[]) {
        const record = meta[0]["data"];
        if (!record) return;
        const window = record["logWindow"];
        const timeReference = record["timeReference"];

        const mapRef = record["mapReference"];
        const level = Number(mapRef["level"]);
        console.log({ level });

        const simbaVersion = record["simbaVersion"];

        if (!window) throw this.#error("Missing logWindow in Metadata");
        if (!timeReference) throw this.#error("Missing timeReference in Metadata");
        if (Number.isNaN(level)) throw this.#error("Missing level in Metadata");
        if (!simbaVersion) throw this.#error("Missing simba version from Metadata");
        const { epochTimestamp, localTimestamp } = timeReference;
        if (!epochTimestamp || !localTimestamp) throw this.#error("Missing Epoch || Local Timestamp");
        const diff = Number(epochTimestamp) - Number(localTimestamp);
        const fileMeta: IonFileMetadata = {
            diff,
            startTime: this.toEpoch(window["startTime"], diff),
            endTime: this.toEpoch(window["endTime"], diff),
            simbaVersion,
            level: Number(level),
        };
        this.#metadata = fileMeta;
    }
    toEpoch(time: string | number, diff?: number) {
        if (!diff) diff = this.#metadata.diff;
        if (!diff) throw this.#error("Metadata has not been parsed to be able to determine epoch time");

        const t = Number(time);
        const date = new Date((t + diff) * 1000);
        return date;
    }
    toJSON() {
        return {
            bot: this.botId,
            date: this.filedate.toLocaleDateString(),
            path: this.filepath,
            name: this.filename,
            simbaVersion: this.simbaVersion,
            level: this.level,
            startTime: this.startTime.toLocaleString(),
            endTime: this.endTime.toLocaleString(),
        };
    }
    #error(message: string) {
        return new Error(`[file:${this.filename}]: ${message}`);
    }
}

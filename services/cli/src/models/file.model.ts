import path from "path";
export class FileModel {
    botId: string;
    filename: string;
    filepath: string;
    filedate: Date;

    constructor(filepath: string) {
        this.filepath = filepath;
        this.filename = path.basename(filepath);
        this.parse(this.filename);
    }

    parse(filename: string) {
        const [_, botId, date, time] = filename.split("_");
        this.botId = botId;
        const y = Number(date.slice(0, 4));
        const m = Number(date.slice(4, 6));
        const d = Number(date.slice(6, 8));
        const h = Number(time.slice(0, 2));
        const mm = Number(time.slice(2, 4));
        const ss = Number(time.slice(4, 6));
        this.filedate = new Date(Date.UTC(y, m - 1, d, h, mm, ss));
    }
    toJSON() {
        return {
            bot: this.botId,
            date: this.filedate.toLocaleDateString(),
            path: this.filepath,
            name: this.filename,
        };
    }
}

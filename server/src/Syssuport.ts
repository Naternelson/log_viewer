import { Client, ClientCallback } from "ssh2";
import fs from "fs";
import dotenv from "dotenv";
export class Syssuport {
    #ready: boolean = false;
    get ready() {
        return this.#ready;
    }
    #client = new Client();
    #buffer: [string, ClientCallback][] = [];
    constructor() {
        dotenv.config();
        const host = process.env.SSH_HOST!;
        const user = process.env.SSH_USER!;
        const keyPath = process.env.SSH_KEY_PATH!;
        if (![host, user, keyPath].every(Boolean) || !fs.existsSync(keyPath))
            throw new Error("Environment is not setup for SSH commands");

        this.#client.connect({ host: host, privateKey: fs.readFileSync(keyPath), username: user });
        this.#client.on("ready", () => {
            this.#ready = true;
            this.#drain();
        });
    }
    #drain() {
        if (!this.ready) return;
        const cmds = this.#buffer;
        this.#buffer = [];
        cmds.forEach(async ([cmd, cb]) => {
            this.#client.exec(cmd, cb);
        });
    }
    execute(cmd: string, cb: ClientCallback) {
        this.#buffer.push([cmd, cb]);
        this.#drain();
    }
    close() {
        this.#client.end();
        this.#ready = false;
    }
}

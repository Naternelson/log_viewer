import { Client, ClientCallback } from "ssh2";
import fs from "fs";
import dotenv from "dotenv";

export class SyssuportClient {
    #ready = false;
    get ready() {
        return this.#ready;
    }

    #client = new Client();
    #queue: (() => void)[] = [];
    #onReadyQueue: (() => void)[] = [];
    constructor() {
        this.#client.on("ready", () => {
            this.#ready = true;
            this.#drainReady();
            this.#drain();
        });
    }
    connect() {
        dotenv.config({
            quiet: true,
        });
        const host = process.env.SSH_HOST!;
        const user = process.env.SSH_USER!;
        const keyPath = process.env.SSH_KEY_PATH!;

        if (![host, user, keyPath].every(Boolean) || !fs.existsSync(keyPath)) {
            throw new Error("Environment is not setup for SSH commands");
        }
        this.#client.connect({
            host,
            privateKey: fs.readFileSync(keyPath),
            username: user,
        });
    }
    onReady(fn: () => void) {
        this.#onReadyQueue.push(fn);
    }
    #drain() {
        if (!this.ready) return;
        const q = this.#queue;
        this.#queue = [];
        q.forEach((fn) => fn());
    }
    #drainReady() {
        const q = this.#onReadyQueue;
        this.#onReadyQueue = [];
        q.forEach((fn) => fn());
    }

    execute(cmd: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const run = () => {
                this.#client.exec(cmd, (err, stream) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    let stdout = "";
                    let stderr = "";
                    stream.on("data", (chunk: Buffer) => {
                        stdout += chunk.toString("utf8");
                    });
                    stream.stderr.on("data", (chunk: Buffer) => {
                        stderr += chunk.toString("utf8");
                    });
                    stream.on("close", (code: number) => {
                        if (code === 0) resolve(stdout);
                        else reject(new Error(`Remote command failed (${code}): ${stderr || stdout}`));
                    });
                });
            };
            this.#queue.push(run);
            this.#drain();
        });
    }

    close() {
        this.#client.end();
        this.#ready = false;
    }
}

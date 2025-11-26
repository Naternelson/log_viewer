import express, { Request, Response } from "express";
import { sClient } from "../sysuportclient";

type IonMode = "json" | "text" | "denormalized" | "diag" | "metadata";

type IonParseRequest = {
    filepath: string;
    mode: IonMode;
    timeout?: number;
};

const Modes: IonMode[] = ["json", "text", "denormalized", "diag", "metadata"] as const;
export const ionParseRouter = express.Router();
ionParseRouter.post("/ion-parse", async (req: Request<unknown, unknown, IonParseRequest>, res: Response) => {
    const { filepath, mode, timeout } = req.body ?? {};

    // 1) Basic validation
    if (!filepath || !mode) {
        return res.status(400).json({
            error: "filepath and mode are required",
            filepath,
            mode,
        });
    }

    if (!Modes.includes(mode)) {
        return res.status(400).json({
            error: "mode must be one of the supported values",
            validModes: Modes,
            received: mode,
        });
    }

    // 2) Timeout normalization (default 90s)
    const parsedTimeout = timeout === undefined || timeout === null ? 90_000 : Number(timeout);

    const tmout = Number.isNaN(parsedTimeout) ? 90_000 : parsedTimeout;

    // 3) Build IonParser command
    const configs = ["-s Console", "-l None"];

    if (mode === "json") configs.push("-m ToJson");
    if (mode === "denormalized") configs.push("-m ToDenormalizedJson");
    if (mode === "diag") configs.push("-m GetDiag");
    if (mode === "metadata") configs.push("-m GetMetadata");
    if (mode === "text") configs.push("-m ToText");

    // If your filepath can have spaces, quote it:
    const command = `"IonParser ${configs.join(" ")} -- ${filepath}"`;

    try {
        const result = await withTimeout(runIonParser(command), tmout, `IonParser timed out after ${tmout} ms`);

        // 4) Shape response based on mode
        if (mode === "text") {
            // plain text output – don’t JSON.parse this
            return res.status(200).send(result);
        } else {
            let parsed;
            try {
                parsed = JSON.parse(result);
            } catch {
                // IonParser claimed to output JSON, but didn’t
                return res.status(500).json({
                    error: "Failed to parse IonParser output as JSON",
                    command,
                });
            }

            return res.status(200).json(parsed);
        }
    } catch (err: any) {
        // Distinguish timeout vs generic error
        const msg = err instanceof Error ? err.message : String(err);
        const isTimeout = msg.includes("timed out");

        console.error("Error running IonParser Command:", err);

        return res.status(isTimeout ? 504 : 500).json({
            error: isTimeout ? "IonParser command timed out" : "Error running IonParser Command",
            command,
            details: msg,
        });
    }
});

/**
 * Wraps sClient.execute in a Promise<string>
 */
function runIonParser(command: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
        sClient.execute(command, (err: unknown, stream: any) => {
            if (err) {
                return reject(err);
            }

            let stdout = "";
            let stderr = "";

            stream.stdout.on("data", (data: Buffer | string) => {
                stdout += data.toString();
            });

            stream.stderr.on("data", (data: Buffer | string) => {
                stderr += data.toString();
            });

            stream.on("close", (code: number) => {
                if (code !== 0) {
                    return reject(new Error(`IonParser exited with code ${code}. stderr: ${stderr || "<empty>"}`));
                }
                return resolve(stdout);
            });
        });
    });
}

/**
 * Generic timeout wrapper
 */
function withTimeout<T>(promise: Promise<T>, ms: number, message = "Operation timed out"): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(message));
        }, ms);

        promise
            .then((val) => {
                clearTimeout(timer);
                resolve(val);
            })
            .catch((err) => {
                clearTimeout(timer);
                reject(err);
            });
    });
}

import { ParseDateResult } from "./types.parse";

export function parseInputDate(input: string): ParseDateResult {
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

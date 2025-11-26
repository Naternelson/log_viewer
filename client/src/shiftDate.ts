export type TimeUnit = "d" | "h" | "m" | "s";

export function shiftDate(target: Date, offset: number, unit: TimeUnit) {
    const d = new Date(target);
    let ms = 0;
    switch (unit) {
        case "d":
            ms = offset * 24 * 60 * 60 * 1000;
            break;
        case "h":
            ms = offset * 60 * 60 * 1000;
            break;
        case "m":
            ms = offset * 60 * 1000;
            break;
        case "s":
            ms = offset * 1000;
            break;
    }
    return new Date(d.getTime() + ms);
}

export const TIME_12H_REGEX = /^(?<hour>\d{1,2}):(?<minute>\d{1,2})(?::(?<second>\d{1,2}))?\s*(?<ampm>AM|PM)$/i;
export const parseTime = (targetDate: Date, str: string) => {
    const m = TIME_12H_REGEX.exec(str);
    if (!m || !m.groups) return null;

    let hour = Number(m.groups.hour);
    const minute = Number(m.groups.minute);
    const second = m.groups.second ? Number(m.groups.second) : 0;
    const ampm = m.groups.ampm.toUpperCase();

    if (hour < 1 || hour > 12) return null;
    if (minute < 0 || minute > 59) return null;
    if (second < 0 || second > 59) return null;

    if (ampm === "PM" && hour !== 12) hour += 12;
    if (ampm === "AM" && hour === 12) hour = 0;

    const yyyy = targetDate.getFullYear();
    const mm = targetDate.getMonth() - 1;
    const dd = targetDate.getDate();

    return new Date(yyyy, mm, dd, hour, minute, second);
};

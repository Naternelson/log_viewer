import { Box, InputAdornment, List, ListItem, Popover, Popper, TextField } from "@mui/material";
import { CalendarToday } from "@mui/icons-material";
import {
    createContext,
    useContext,
    useRef,
    useState,
    type ChangeEventHandler,
    type FocusEventHandler,
    type FormEventHandler,
} from "react";
import { parseTime, shiftDate, type TimeUnit } from "./shiftDate";

type DateRangeFormCtx = {
    targetDate: Date;
    offset: number;
    offsetUnit: TimeUnit;
    boundaryDate: Date;
    onChange: (field: string) => (value: unknown) => void | string | true;
};
const DateRangeContext = createContext<DateRangeFormCtx>({} as DateRangeFormCtx);

const useDateRangeForm = () => useContext(DateRangeContext);

export const DateRangeForm = (options?: { range?: number; rangeUnits?: DateRangeFormCtx["offsetUnit"] }) => {
    const lastTouch = useRef<"boundary" | "offset">("offset");
    const [targetDate, setTargetDate] = useState<Date>(new Date());
    const [offset, setOffset] = useState<DateRangeFormCtx["offset"]>(options?.range !== undefined ? options.range : -5);
    const [offsetUnit, setOffsetUnit] = useState<DateRangeFormCtx["offsetUnit"]>(
        options?.rangeUnits !== undefined ? options.rangeUnits : "m"
    );
    const [boundaryDate, setBoundaryDate] = useState(shiftDate(targetDate, offset, offsetUnit));

    const onChange: DateRangeFormCtx["onChange"] = (field) => (value) => {
        switch (field) {
            case "targetDate":
                if (typeof value !== "string" || typeof value !== "number" || (value as any) instanceof Date)
                    setTargetDate(new Date(value as any));
                break;
            case "offset":
                if (typeof value === "number") {
                    setOffset(value);
                    lastTouch.current = "offset";
                }
                break;
            case "offsetUnit":
                if (typeof value === "string" && ["d", "h", "m", "s"].includes(value)) {
                    setOffsetUnit(value as TimeUnit);
                    lastTouch.current = "offset";
                }
                break;
            case "boundaryDate":
                if (typeof value !== "string" || typeof value !== "number" || (value as any) instanceof Date) {
                    setBoundaryDate(new Date(value as any));
                    lastTouch.current = "boundary";
                }
                break;
        }
    };
    const value: DateRangeFormCtx = {
        targetDate,
        offset,
        offsetUnit,
        boundaryDate,
        onChange,
    };
    const onSubmit: FormEventHandler = (e) => {
        e.preventDefault();
        console.log({ value });
    };
    return (
        <DateRangeContext.Provider value={value}>
            <Box onSubmit={onSubmit} component={"form"}>
                <TargetDateField />
                <TimeField />
            </Box>
        </DateRangeContext.Provider>
    );
};
const regex = /^(?<month>\d{1,2})[\/\-.](?<day>\d{1,2})[\/\-.](?<year>\d{4})$/;
const TargetDateField = () => {
    const { targetDate, onChange: oc } = useDateRangeForm();
    const [displayValue, setDisplayValue] = useState(new Date().toLocaleDateString());
    const onChange: ChangeEventHandler<HTMLInputElement> = (e) => {
        setDisplayValue(e.target.value);
    };
    const onBlur: FocusEventHandler<HTMLInputElement> = () => {
        const m = regex.exec(displayValue.trim());
        if (!m) {
            setDisplayValue(targetDate.toLocaleDateString());
            return;
        }
        const { month, day, year } = m.groups!;
        const date = new Date(Number(year), Number(month) - 1, Number(day));
        oc("targetDate")(date);
        setDisplayValue(date.toLocaleDateString());
    };

    return (
        <Box sx={{ maxWidth: "175px" }}>
            <TextField
                onBlur={onBlur}
                onChange={onChange}
                fullWidth
                variant="outlined"
                placeholder="MM/DD/YYYY"
                slotProps={{
                    input: {
                        endAdornment: (
                            <InputAdornment position="end">
                                <CalendarToday fontSize="small" />
                            </InputAdornment>
                        ),
                    },
                }}
            />
        </Box>
    );
};

const TimeField = () => {
    const { targetDate, onChange: oc } = useDateRangeForm();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const [displayValue, setDisplayValue] = useState(targetDate.toLocaleTimeString());
    const onFocus = () => {
        setOpen(true);
    };
    const onContextBlur = () => {
        setOpen(false);
        onBlur();
    };

    const onChange: ChangeEventHandler<HTMLInputElement> = (e) => {
        const value = e.target.value;
        setDisplayValue(value);
    };
    const onBlur = () => {
        const d = parseTime(targetDate, displayValue) ?? targetDate;
        setDisplayValue(d.toLocaleTimeString());
        oc("targetDate")(d);
    };

    return (
        <Box onFocus={onFocus} onBlur={onContextBlur} ref={ref}>
            <TextField placeholder="HH:SS" fullWidth value={displayValue} onChange={onChange} />
            <Popper open={open} anchorEl={ref.current}>
                <TimePopper />
            </Popper>
        </Box>
    );
};

const hourOptions = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const minuteOptions = Array(60)
    .fill(undefined)
    .map((_, i) => i + 1);
const ampmOptions = ["AM", "PM"];
const TimePopper = () => {
    const [hour, setHour] = useState(12);
    const [minute, setMinute] = useState(0);
    const [ampm, setAmpm] = useState("AM");
    return (
        <Box sx={{ display: "flex", flexDirection: "row", overflow: "hidden", maxHeight: "200px" }}>
            <List sx={{ maxHeight: "200px", overflow: "auto" }}>
                {hourOptions.map((hh) => (
                    <ListItem>{String(hh).padStart(2, "0")}</ListItem>
                ))}
            </List>
            <List sx={{ maxHeight: "200px", overflow: "auto" }}>
                {minuteOptions.map((mm) => (
                    <ListItem>{String(mm).padStart(2, "0")}</ListItem>
                ))}
            </List>
            <List sx={{ maxHeight: "200px", overflow: "auto" }}>
                {ampmOptions.map((ampm) => (
                    <ListItem>{String(ampm)}</ListItem>
                ))}
            </List>
        </Box>
    );
};

import { minutesToTime, timeToMinutes } from "@/lib/dateTime";

export function generateSlots(startTime, endTime, interval = 30) {
    const slots = [];

    let cursor = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);

    while (cursor + interval <= end) {
        slots.push(minutesToTime(cursor));
        cursor += interval;
    }

    return slots;
}

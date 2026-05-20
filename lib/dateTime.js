export function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function isValidDateString(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isValidTimeString(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function timeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);

    return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes) {
    const normalizedMinutes = totalMinutes % (24 * 60);
    const hours = Math.floor(normalizedMinutes / 60);
    const minutes = normalizedMinutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function addMinutes(time, minutesToAdd) {
    return minutesToTime(timeToMinutes(time) + minutesToAdd);
}

export function isPastSlot(date, startTime) {
    if (date !== getLocalDateString()) {
        return false;
    }

    const now = new Date();
    const slotMinutes = timeToMinutes(startTime);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    return slotMinutes <= currentMinutes;
}

// Utility functions for date and time handling this is always very handy in projects.
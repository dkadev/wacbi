// Mirrors app/src/lib/chat-dates.ts (parseChatDate).
// Keep both in sync: api/ is CommonJS and cannot import from the Next.js app.
const CHAT_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})$/;

function parseChatDate(raw) {
    if (typeof raw !== "string") {
        return null;
    }
    const match = raw.trim().match(CHAT_DATE_PATTERN);
    if (match) {
        const [, day, month, year, hours, minutes, seconds] = match;
        const date = new Date(
            2000 + Number(year),
            Number(month) - 1,
            Number(day),
            Number(hours),
            Number(minutes),
            Number(seconds)
        );
        return Number.isNaN(date.getTime()) ? null : date;
    }
    const fallback = new Date(raw);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
}

module.exports = { parseChatDate };

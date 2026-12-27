// Mirrored by api/lib/chat-dates.js (parseChatDate). Keep both in sync:
// api/ is CommonJS and cannot import from the Next.js app.
const CHAT_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{2})\s+(\d{1,2}):(\d{2}):(\d{2})$/

export function parseChatDate(raw: string): Date | null {
    const match = raw.trim().match(CHAT_DATE_PATTERN)
    if (match) {
        const [, day, month, year, hours, minutes, seconds] = match
        const date = new Date(
            2000 + Number(year),
            Number(month) - 1,
            Number(day),
            Number(hours),
            Number(minutes),
            Number(seconds)
        )
        return Number.isNaN(date.getTime()) ? null : date
    }
    const fallback = new Date(raw)
    return Number.isNaN(fallback.getTime()) ? null : fallback
}

export function formatChatTime(raw: string): string {
    const date = parseChatDate(raw)
    if (!date) return raw
    return new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
    }).format(date)
}

export function chatDayKey(raw: string): string | null {
    const date = parseChatDate(raw)
    return date ? date.toDateString() : null
}

export function chatDayLabel(raw: string): string {
    const date = parseChatDate(raw)
    if (!date) return raw
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const day = new Date(date)
    day.setHours(0, 0, 0, 0)
    const days = Math.round((today.getTime() - day.getTime()) / 86400000)
    if (days === 0) return "Today"
    if (days === 1) return "Yesterday"
    return new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date)
}

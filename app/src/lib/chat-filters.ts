// Pure mapping between the chats table's TanStack column-filter state and
// the query params consumed by GET /api/chats. No React imports so the
// mapping can be exercised directly in Node.
export type ChatColumnFilter = {
    id: string
    value: unknown
}

export type ChatDateFilterValue = {
    from?: string
    to?: string
}

export type ChatParticipantsFilterValue = {
    values: string[]
    mode: "any" | "all"
}

const DATE_COLUMN_PARAMS: Record<string, { from: string; to: string }> = {
    dateFirstMessage: { from: "firstMessageFrom", to: "firstMessageTo" },
    dateLastMessage: { from: "lastMessageFrom", to: "lastMessageTo" },
}

export const PAGE_SIZE_OPTIONS = [10, 20, 50]
export const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100
const MAX_PAGE = 10000

// Pagination params mirror api/controllers/index.js (pageNumber/pageSize).
// Keep both in sync: api/ is CommonJS and cannot import from the Next.js app.
export function parsePageParam(value: string | null): number {
    const parsed = Number.parseInt(value ?? "", 10)
    if (Number.isNaN(parsed) || parsed < 1) {
        return 1
    }
    return Math.min(MAX_PAGE, parsed)
}

export function parseLimitParam(value: string | null): number {
    const parsed = Number.parseInt(value ?? "", 10)
    if (Number.isNaN(parsed)) {
        return DEFAULT_PAGE_SIZE
    }
    return Math.min(MAX_PAGE_SIZE, Math.max(1, parsed))
}

export function buildChatsUrlQuery(
    filters: ChatColumnFilter[],
    page: number,
    limit: number
): string {
    const params = new URLSearchParams(serializeChatFilters(filters, true))
    params.set("page", String(page))
    params.set("limit", String(limit))
    return params.toString()
}

export function buildChatsServerQuery(
    filters: ChatColumnFilter[],
    page: number,
    limit: number
): string {
    const params = new URLSearchParams(serializeChatFilters(filters))
    params.set("page", String(page))
    params.set("limit", String(limit))
    return params.toString()
}

export function serializeChatFilters(
    filters: ChatColumnFilter[],
    includeName = false
): string {
    const params = new URLSearchParams()
    for (const { id, value } of filters) {
        const dateParams = DATE_COLUMN_PARAMS[id]
        if (dateParams) {
            const range = (value ?? {}) as ChatDateFilterValue
            if (range.from) {
                params.set(dateParams.from, range.from)
            }
            if (range.to) {
                params.set(dateParams.to, range.to)
            }
        } else if (id === "participants") {
            const selection = (value ?? {}) as ChatParticipantsFilterValue
            const values = Array.isArray(selection.values)
                ? selection.values.filter(
                      (name) => typeof name === "string" && name.length > 0
                  )
                : []
            if (values.length > 0) {
                params.set("participants", values.join(","))
                if (selection.mode === "all") {
                    params.set("match", "all")
                }
            }
        } else if (includeName && id === "chatName") {
            const name = typeof value === "string" ? value.trim() : ""
            if (name) {
                params.set("name", name)
            }
        }
    }
    return params.toString()
}

export function parseChatFilters(search: string): ChatColumnFilter[] {
    const params = new URLSearchParams(search)
    const filters: ChatColumnFilter[] = []
    for (const [columnId, dateParams] of Object.entries(DATE_COLUMN_PARAMS)) {
        const from = params.get(dateParams.from)
        const to = params.get(dateParams.to)
        if (from || to) {
            filters.push({
                id: columnId,
                value: { from: from ?? undefined, to: to ?? undefined },
            })
        }
    }
    const participants = params.get("participants")
    if (participants) {
        const values = participants
            .split(",")
            .map((name) => name.trim())
            .filter(Boolean)
        if (values.length > 0) {
            filters.push({
                id: "participants",
                value: {
                    values,
                    mode: params.get("match") === "all" ? "all" : "any",
                },
            })
        }
    }
    const name = params.get("name")
    if (name) {
        filters.push({ id: "chatName", value: name })
    }
    return filters
}

export interface HighlightSegment {
    text: string
    match: boolean
}

export interface MessageSearchResult {
    chatId: string
    chatName: string
    messageIndex: number
    author: string
    date: string
    content: string
    snippet: string
}

export interface SearchResponse {
    query: string
    total: number
    results: MessageSearchResult[]
}

const regexMetaPattern = /[.*+?^${}()|[\]\\]/g

export function literalRegExpSource(query: string): string {
    return query.replace(regexMetaPattern, "\\$&")
}

export function splitOnQuery(text: string, query: string): HighlightSegment[] {
    if (!query) {
        return [{ text, match: false }]
    }
    const global = new RegExp(literalRegExpSource(query), "gi")
    const segments: HighlightSegment[] = []
    let last = 0
    for (const match of text.matchAll(global)) {
        const start = match.index ?? 0
        if (start > last) {
            segments.push({ text: text.slice(last, start), match: false })
        }
        segments.push({ text: match[0], match: true })
        last = start + match[0].length
    }
    if (last < text.length) {
        segments.push({ text: text.slice(last), match: false })
    }
    return segments.length > 0 ? segments : [{ text, match: false }]
}

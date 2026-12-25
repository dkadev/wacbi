"use client"

import { useState } from "react"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { splitOnQuery, type MessageSearchResult } from "@/lib/search"
import { chatDayLabel } from "@/lib/chat-dates"

function SearchForm({ onSearch }: { onSearch: (query: string) => void }) {
    const [value, setValue] = useState("")

    return (
        <form
            className="flex w-full items-center gap-2"
            onSubmit={(event) => {
                event.preventDefault()
                onSearch(value)
            }}
        >
            <Input
                placeholder="Search messages in all chats..."
                value={value}
                maxLength={200}
                onChange={(event) => setValue(event.target.value)}
            />
            <Button type="submit" size="icon" aria-label="Search">
                <Search className="h-4 w-4" />
            </Button>
        </form>
    )
}

function HighlightedText({ text, query }: { text: string; query: string }) {
    return (
        <>
            {splitOnQuery(text, query).map((segment, index) =>
                segment.match ? (
                    <mark key={index} className="rounded-sm bg-yellow-200 px-0.5 dark:bg-yellow-500/40">
                        {segment.text}
                    </mark>
                ) : (
                    <span key={index}>{segment.text}</span>
                )
            )}
        </>
    )
}

interface ResultListProps {
    results: MessageSearchResult[]
    query: string
}

function ResultList({ results, query }: ResultListProps) {
    return (
        <ul className="flex flex-col gap-2">
            {results.map((result, position) => (
                <li key={`${result.chatId}-${result.messageIndex}`}>
                    <a
                        href={`/chats/${result.chatId}?q=${encodeURIComponent(query)}&m=${result.messageIndex}`}
                        className="block rounded-md border p-3 transition-colors hover:bg-muted"
                        aria-label={`Open chat ${result.chatName} at message ${result.messageIndex + 1}`}
                    >
                        <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-medium">
                                {result.chatName}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                                {result.author} · {chatDayLabel(result.date)}
                            </span>
                        </div>
                        <p className="mt-1 break-words text-sm text-muted-foreground">
                            <HighlightedText text={result.snippet} query={query} />
                        </p>
                    </a>
                </li>
            ))}
        </ul>
    )
}

const IDLE_PROMPT = "Find what was said, where it was said. Searches message content across all of your chats."
const NO_RESULTS_PREFIX = "No messages found for"

export default function GlobalSearchSidebar() {
    const [state, setState] = useState<"idle" | "loading" | "done">("idle")
    const [results, setResults] = useState<MessageSearchResult[]>([])
    const [query, setQuery] = useState("")

    const search = async (rawQuery: string) => {
        const trimmed = rawQuery.trim()
        if (!trimmed) return
        setState("loading")
        setQuery(trimmed)
        try {
            const apiUrl =
                process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"
            const response = await fetch(
                `${apiUrl}/search?q=${encodeURIComponent(trimmed)}`
            )
            if (!response.ok) {
                throw new Error("Search failed")
            }
            const data: { results: MessageSearchResult[] } = await response.json()
            setResults(data.results)
            setState("done")
        } catch (error) {
            console.error("Error searching messages:", error)
            setResults([])
            setState("done")
        }
    }

    return (
        <div className="flex h-full min-h-0 flex-col gap-3 p-3">
            <h2 className="text-sm font-semibold text-muted-foreground">
                Search in messages
            </h2>
            <SearchForm onSearch={(value) => void search(value)} />
            <div className="min-h-0 flex-1 overflow-auto">
                {state === "idle" && (
                    <p className="text-sm text-muted-foreground">{IDLE_PROMPT}</p>
                )}
                {state === "loading" && (
                    <p className="text-sm text-muted-foreground">Searching…</p>
                )}
                {state === "done" &&
                    (results.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {NO_RESULTS_PREFIX} <span className="font-medium">{query}</span>.
                        </p>
                    ) : (
                        <ResultList results={results} query={query} />
                    ))}
            </div>
        </div>
    )
}

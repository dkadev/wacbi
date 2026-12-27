"use client"

import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react"
import {
    ChevronDown,
    ChevronUp,
    Loader2,
    MessageCircle,
    Search,
    X,
} from "lucide-react"

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import ChatBubble from "@/components/chat/ChatBubble"
import { chatDayKey, chatDayLabel } from "@/lib/chat-dates"
import { literalRegExpSource } from "@/lib/search"

// Mirrors api/lib/message-window.js (DEFAULT_LIMIT).
const PAGE_SIZE = 100

interface WindowedMessage {
    index: number
    author: string
    content: string
    date: string
}

interface ChatWindowProps {
    chatId: string
    title: string
    initialMessages: WindowedMessage[]
    totalMessages: number
    initialQuery?: string
    initialMessageIndex?: number
}

type InFlight = "older" | "all" | null

// useLayoutEffect is a no-op on the server; keep SSR quiet.
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

const ChatWindow: React.FC<ChatWindowProps> = ({
    chatId,
    title,
    initialMessages,
    totalMessages,
    initialQuery,
    initialMessageIndex,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const sentinelRef = useRef<HTMLDivElement>(null)
    const prependAnchor = useRef<{ height: number; top: number } | null>(null)
    const didInitialScroll = useRef(false)
    const inFlightRef = useRef<InFlight>(null)

    const [messages, setMessages] = useState<WindowedMessage[]>(initialMessages)
    const [hasMore, setHasMore] = useState(
        () => (initialMessages[0]?.index ?? totalMessages) > 0
    )
    const [inFlight, setInFlight] = useState<InFlight>(null)
    const [fullHistoryError, setFullHistoryError] = useState(false)

    const [queryInput, setQueryInput] = useState(initialQuery ?? "")
    const [activeIndex, setActiveIndex] = useState<number | null>(() => {
        if (!initialQuery || initialMessages.length === 0) {
            return null
        }
        const pattern = new RegExp(literalRegExpSource(initialQuery.trim()), "i")
        const matchIndexes = initialMessages
            .filter((msg) => pattern.test(msg.content))
            .map((msg) => msg.index)
        if (matchIndexes.length === 0) {
            return null
        }
        return initialMessageIndex !== undefined &&
            matchIndexes.includes(initialMessageIndex)
            ? initialMessageIndex
            : matchIndexes[0]
    })

    const query = queryInput.trim()
    const searching = query.length > 0

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"

    // Reading through a function keeps TypeScript from narrowing the ref
    // around the fetch guards (the mutation happens inside beginFetch).
    const currentFetch = useCallback((): InFlight => inFlightRef.current, [])

    const beginFetch = useCallback((kind: Exclude<InFlight, null>) => {
        inFlightRef.current = kind
        setInFlight(kind)
    }, [])

    const endFetch = useCallback((kind: Exclude<InFlight, null>) => {
        if (inFlightRef.current === kind) {
            inFlightRef.current = null
            setInFlight(null)
        }
    }, [])

    // Capture the viewport right before a prepend commit so it can be
    // restored after the DOM grows (manual anchoring: Safari has no
    // overflow-anchor).
    const capturePrependAnchor = useCallback(() => {
        const container = scrollRef.current
        if (container) {
            prependAnchor.current = {
                height: container.scrollHeight,
                top: container.scrollTop,
            }
        }
    }, [])

    const loadOlder = useCallback(
        async (before: number) => {
            if (currentFetch() !== null || before <= 0) {
                if (before <= 0) {
                    setHasMore(false)
                }
                return
            }
            beginFetch("older")
            try {
                const res = await fetch(
                    `${apiUrl}/chats/${chatId}/messages?before=${before}&limit=${PAGE_SIZE}`
                )
                if (!res.ok) {
                    throw new Error(`Failed to load older messages (${res.status})`)
                }
                const data: { messages: WindowedMessage[]; hasMore: boolean } =
                    await res.json()
                if (currentFetch() !== "older") {
                    return
                }
                capturePrependAnchor()
                setMessages((prev) => {
                    const base = prev[0]?.index ?? totalMessages
                    const fresh = data.messages.filter((msg) => msg.index < base)
                    return [...fresh, ...prev]
                })
                setHasMore(data.hasMore)
            } catch (error) {
                console.error("Loading older messages failed:", error)
            } finally {
                endFetch("older")
            }
        },
        [
            apiUrl,
            chatId,
            capturePrependAnchor,
            currentFetch,
            beginFetch,
            endFetch,
            totalMessages,
        ]
    )

    const loadAll = useCallback(async () => {
        if (currentFetch() === "all") {
            return
        }
        beginFetch("all")
        try {
            const res = await fetch(`${apiUrl}/chats/${chatId}`)
            if (!res.ok) {
                throw new Error(`Failed to load the full chat (${res.status})`)
            }
            const data: {
                messages: { author: string; content: string; date: string }[]
            } = await res.json()
            if (currentFetch() !== "all") {
                return
            }
            capturePrependAnchor()
            setMessages(
                data.messages.map((msg, index) => ({
                    index,
                    author: msg.author,
                    content: msg.content,
                    date: msg.date,
                }))
            )
            setHasMore(false)
            setFullHistoryError(false)
        } catch (error) {
            console.error("Loading all messages failed:", error)
            setFullHistoryError(true)
        } finally {
            endFetch("all")
        }
    }, [apiUrl, chatId, capturePrependAnchor, currentFetch, beginFetch, endFetch])

    // In-chat search always reflects the full history: trigger one background
    // full fetch when a search starts while older messages are unloaded.
    // Deferred to a microtask so the effect body never sets state itself, and
    // latched on failure so a down API cannot cause a tight retry loop.
    const searchNeedsFullHistory = searching && hasMore && !fullHistoryError
    useEffect(() => {
        if (searchNeedsFullHistory && inFlight === null) {
            queueMicrotask(() => void loadAll())
        }
    }, [searchNeedsFullHistory, inFlight, loadAll])

    // Positioning on open: newest message for normal opens; deep links stay
    // in search mode and are handled by the search effect below. Runs again
    // when a search is cleared, never when older history prepends.
    const prevSearchingRef = useRef(searching)
    useEffect(() => {
        if (searching) {
            prevSearchingRef.current = true
            return
        }
        const wasSearching = prevSearchingRef.current
        prevSearchingRef.current = false
        if (didInitialScroll.current && !wasSearching) {
            return
        }
        didInitialScroll.current = true
        const container = scrollRef.current
        if (container) {
            container.scrollTop = container.scrollHeight
        }
    }, [searching])

    const matches = useMemo(() => {
        if (!searching) return []
        const pattern = new RegExp(literalRegExpSource(query), "i")
        return messages.filter((msg) => pattern.test(msg.content))
    }, [messages, query, searching])

    const foundPosition = matches.findIndex((msg) => msg.index === activeIndex)
    const effectivePosition = foundPosition >= 0 ? foundPosition : 0

    // Search navigation: keep the focused match centered. The active match is
    // tracked by absolute index, so background history loads never move the
    // focus to a different message.
    useEffect(() => {
        if (!searching || matches.length === 0) {
            return
        }
        const container = scrollRef.current
        if (!container) {
            return
        }
        const target = container.querySelector(
            `[data-message-index="${matches[effectivePosition]?.index}"]`
        )
        target?.scrollIntoView({ block: "center" })
    }, [matches, effectivePosition, searching])

    // Restore the viewport after a prepend commits.
    useIsoLayoutEffect(() => {
        const container = scrollRef.current
        const anchor = prependAnchor.current
        if (!container || !anchor) {
            return
        }
        prependAnchor.current = null
        container.scrollTop = anchor.top + (container.scrollHeight - anchor.height)
    })

    // Auto-load older pages when the top of the loaded window comes into view.
    // The initial scroll-to-bottom runs first, so the sentinel is skipped on
    // open; the callback re-checks for extra safety.
    useEffect(() => {
        if (searching || !hasMore || inFlight !== null) {
            return
        }
        const sentinel = sentinelRef.current
        const container = scrollRef.current
        if (!sentinel || !container) {
            return
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (!didInitialScroll.current) {
                    return
                }
                if (entries.some((entry) => entry.isIntersecting)) {
                    void loadOlder(messages[0]?.index ?? totalMessages)
                }
            },
            { root: container, rootMargin: "200px 0px 0px 0px" }
        )
        observer.observe(sentinel)
        return () => observer.disconnect()
    }, [searching, hasMore, inFlight, loadOlder, messages, totalMessages])

    const stepMatch = (direction: 1 | -1) => {
        if (matches.length === 0) {
            return
        }
        const next =
            (effectivePosition + direction + matches.length) % matches.length
        setActiveIndex(matches[next].index)
    }

    const visible = searching ? matches : messages
    const fullHistoryPending = searching && hasMore

    return (
        <Card className="flex min-h-0 w-full flex-1 flex-col">
            <CardHeader className="flex-row items-center gap-3 space-y-0 rounded-t-md bg-primary px-4 py-3 text-primary-foreground">
                <Avatar className="h-9 w-9 shrink-0">
                    <AvatarImage src="/placeholder-user.jpg" alt={title} />
                    <AvatarFallback>{title[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <CardTitle className="truncate text-base">{title}</CardTitle>
                <div className="ml-auto flex items-center gap-1.5">
                    {hasMore && messages.length > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 shrink-0 items-center gap-1.5 border-primary-foreground/30 bg-primary-foreground/15 px-3 text-primary-foreground hover:bg-primary-foreground/25"
                            onClick={() => void loadAll()}
                            disabled={inFlight === "all"}
                        >
                            {inFlight === "all" ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Loading all…
                                </>
                            ) : (
                                "Load all messages"
                            )}
                        </Button>
                    )}
                    <Search className="h-4 w-4 shrink-0 opacity-80" />
                    <Input
                        placeholder="Search in chat..."
                        value={queryInput}
                        maxLength={200}
                        onChange={(event) => {
                            setQueryInput(event.target.value)
                            setFullHistoryError(false)
                        }}
                        className="h-8 w-44 bg-primary-foreground/15 border-primary-foreground/30 text-primary-foreground placeholder:text-primary-foreground/60"
                    />
                    {searching && (
                        <>
                            <span className="shrink-0 text-xs text-primary-foreground/80">
                                {fullHistoryPending
                                    ? "Loading full history…"
                                    : matches.length === 0
                                        ? "0/0"
                                        : `${effectivePosition + 1}/${matches.length}`}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-primary-foreground hover:bg-primary-foreground/20"
                                onClick={() => stepMatch(-1)}
                                disabled={matches.length === 0}
                                aria-label="Previous match"
                            >
                                <ChevronUp className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-primary-foreground hover:bg-primary-foreground/20"
                                onClick={() => stepMatch(1)}
                                disabled={matches.length === 0}
                                aria-label="Next match"
                            >
                                <ChevronDown className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-primary-foreground hover:bg-primary-foreground/20"
                                onClick={() => setQueryInput("")}
                                aria-label="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                </div>
            </CardHeader>
            <CardContent className="min-h-0 flex-1 p-0">
                <div
                    ref={scrollRef}
                    className="flex h-full min-h-64 flex-col gap-2 overflow-auto bg-wallpaper p-4"
                >
                    {messages.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
                            <MessageCircle className="h-10 w-10 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                No messages in this chat yet.
                            </p>
                        </div>
                    ) : (
                        <>
                            {!searching && (hasMore ? (
                                <div ref={sentinelRef} className="relative h-px w-full">
                                    {inFlight === "older" && (
                                        <span className="absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                            Loading older messages…
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <div className="my-2 flex justify-center">
                                    <span className="rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
                                        Beginning of conversation
                                    </span>
                                </div>
                            ))}
                            {searching && matches.length === 0 && (
                                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
                                    <Search className="h-10 w-10 text-muted-foreground" />
                                    <p className="text-sm text-muted-foreground">
                                        {fullHistoryPending
                                            ? "Loading the full history to search it…"
                                            : (
                                                <>
                                                    No messages match{" "}
                                                    <span className="font-medium">{query}</span>.
                                                </>
                                            )}
                                    </p>
                                    {!fullHistoryPending && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setQueryInput("")}
                                        >
                                            Clear search
                                        </Button>
                                    )}
                                </div>
                            )}
                            {visible.map((msg, position) => {
                                const previous = visible[position - 1]
                                const showSeparator =
                                    !previous ||
                                    chatDayKey(previous.date) !== chatDayKey(msg.date)
                                return (
                                    <React.Fragment key={msg.index}>
                                        {showSeparator && (
                                            <div className="my-2 flex justify-center">
                                                <span className="rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
                                                    {chatDayLabel(msg.date)}
                                                </span>
                                            </div>
                                        )}
                                        <div data-message-index={msg.index}>
                                            <ChatBubble
                                                message={msg.content}
                                                author={msg.author}
                                                date={msg.date}
                                                highlight={query}
                                            />
                                        </div>
                                    </React.Fragment>
                                )
                            })}
                        </>
                    )}
                </div>
            </CardContent>
            <CardFooter className="flex items-center gap-2 rounded-b-md bg-muted px-4 py-3">
            </CardFooter>
        </Card>
    )
}

export default ChatWindow

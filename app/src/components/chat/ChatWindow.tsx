"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { ChevronDown, ChevronUp, MessageCircle, Search, X } from "lucide-react"

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import ChatBubble from "@/components/chat/ChatBubble"
import { chatDayKey, chatDayLabel } from "@/lib/chat-dates"
import { literalRegExpSource } from "@/lib/search"

interface ChatWindowProps {
    title: string
    messages: {
        author: string
        content: string
        date: string
    }[]
    initialQuery?: string
    initialMessageIndex?: number
}

const ChatWindow: React.FC<ChatWindowProps> = ({
    title,
    messages,
    initialQuery,
    initialMessageIndex,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const [queryInput, setQueryInput] = useState(initialQuery ?? "")
    const [activeMatch, setActiveMatch] = useState(() => {
        if (!initialQuery || initialMessageIndex === undefined) {
            return 0
        }
        const pattern = new RegExp(literalRegExpSource(initialQuery.trim()), "i")
        let position = 0
        let target = 0
        let found = false
        messages.forEach((msg, index) => {
            if (pattern.test(msg.content)) {
                if (index === initialMessageIndex) {
                    target = position
                    found = true
                }
                position += 1
            }
        })
        return found ? target : 0
    })

    const query = queryInput.trim()
    const searching = query.length > 0

    const matches = useMemo(() => {
        if (!searching) return []
        const pattern = new RegExp(literalRegExpSource(query), "i")
        return messages
            .map((msg, index) => ({ msg, index }))
            .filter(({ msg }) => pattern.test(msg.content))
    }, [messages, query, searching])

    const effectiveActive =
        matches.length > 0 ? Math.min(activeMatch, matches.length - 1) : 0

    useEffect(() => {
        const container = scrollRef.current
        if (!container) {
            return
        }
        if (searching) {
            if (matches.length === 0) {
                return
            }
            const target = container.querySelector(
                `[data-message-index="${matches[effectiveActive]?.index}"]`
            )
            target?.scrollIntoView({ block: "center" })
            return
        }
        container.scrollTop = container.scrollHeight
    }, [matches, effectiveActive, searching, messages])

    const stepMatch = (direction: 1 | -1) => {
        if (matches.length === 0) {
            return
        }
        setActiveMatch(
            (position) =>
                (position + direction + matches.length) % matches.length
        )
    }

    const visible = searching
        ? matches
        : messages.map((msg, index) => ({ msg, index }))

    return (
        <Card className="w-full">
            <CardHeader className="flex-row items-center gap-3 space-y-0 rounded-t-md bg-primary px-4 py-3 text-primary-foreground">
                <Avatar className="h-9 w-9">
                    <AvatarImage src="/placeholder-user.jpg" alt={title} />
                    <AvatarFallback>{title[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <CardTitle className="truncate text-base">{title}</CardTitle>
                <div className="ml-auto flex items-center gap-1.5">
                    <Search className="h-4 w-4 shrink-0 opacity-80" />
                    <Input
                        placeholder="Search in chat..."
                        value={queryInput}
                        maxLength={200}
                        onChange={(event) => setQueryInput(event.target.value)}
                        className="h-8 w-44 bg-primary-foreground/15 border-primary-foreground/30 text-primary-foreground placeholder:text-primary-foreground/60"
                    />
                    {searching && (
                        <>
                            <span className="shrink-0 text-xs text-primary-foreground/80">
                                {matches.length === 0
                                    ? "0/0"
                                    : `${effectiveActive + 1}/${matches.length}`}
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
            <CardContent className="p-0">
                <div
                    ref={scrollRef}
                    className="flex max-h-[calc(100dvh-12rem)] min-h-64 flex-col gap-2 overflow-auto bg-wallpaper p-4"
                >
                    {messages.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
                            <MessageCircle className="h-10 w-10 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                No messages in this chat yet.
                            </p>
                        </div>
                    ) : searching && matches.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
                            <Search className="h-10 w-10 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                No messages match{" "}
                                <span className="font-medium">{query}</span>.
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setQueryInput("")}
                            >
                                Clear search
                            </Button>
                        </div>
                    ) : (
                        visible.map(({ msg, index }, position) => {
                            const previous = visible[position - 1]
                            const showSeparator =
                                !previous ||
                                chatDayKey(previous.msg.date) !==
                                    chatDayKey(msg.date)
                            return (
                                <React.Fragment key={index}>
                                    {showSeparator && (
                                        <div className="my-2 flex justify-center">
                                            <span className="rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
                                                {chatDayLabel(msg.date)}
                                            </span>
                                        </div>
                                    )}
                                    <div data-message-index={index}>
                                        <ChatBubble
                                            message={msg.content}
                                            author={msg.author}
                                            date={msg.date}
                                            highlight={query}
                                        />
                                    </div>
                                </React.Fragment>
                            )
                        })
                    )}
                </div>
            </CardContent>
            <CardFooter className="flex items-center gap-2 rounded-b-md bg-muted px-4 py-3">
            </CardFooter>
        </Card>
    )
}

export default ChatWindow

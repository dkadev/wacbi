"use client"

import React, { useEffect, useRef } from "react"
import { MessageCircle } from "lucide-react"

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import ChatBubble from "@/components/chat/ChatBubble"
import { chatDayKey, chatDayLabel } from "@/lib/chat-dates"

interface ChatWindowProps {
    title: string
    messages: {
        author: string
        content: string
        date: string
    }[]
}

const ChatWindow: React.FC<ChatWindowProps> = ({ title, messages }) => {
    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const container = scrollRef.current
        if (container) {
            container.scrollTop = container.scrollHeight
        }
    }, [messages])

    return (
        <Card className="w-full">
            <CardHeader className="flex-row items-center gap-3 space-y-0 rounded-t-md bg-primary px-4 py-3 text-primary-foreground">
                <Avatar className="h-9 w-9">
                    <AvatarImage src="/placeholder-user.jpg" alt={title} />
                    <AvatarFallback>{title[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <CardTitle className="truncate text-base">{title}</CardTitle>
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
                    ) : (
                        messages.map((msg, index) => {
                            const previous = messages[index - 1]
                            const showSeparator =
                                !previous ||
                                chatDayKey(previous.date) !== chatDayKey(msg.date)
                            return (
                                <React.Fragment key={index}>
                                    {showSeparator && (
                                        <div className="my-2 flex justify-center">
                                            <span className="rounded-full bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
                                                {chatDayLabel(msg.date)}
                                            </span>
                                        </div>
                                    )}
                                    <ChatBubble
                                        message={msg.content}
                                        author={msg.author}
                                        date={msg.date}
                                    />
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

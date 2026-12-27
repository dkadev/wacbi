"use client"

import React, { useState } from "react"
import Image from "next/image"
import { Maximize2 } from "lucide-react"

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { formatChatTime } from "@/lib/chat-dates"
import { detectMediaType } from "@/lib/media-types"
import { splitOnQuery } from "@/lib/search"
import { useChatPreferences } from "@/lib/chat-preferences"
import { MediaViewer } from "@/components/chat/MediaViewer"

// WhatsApp Web conversation colors - readable on both light and dark bubbles
const AUTHOR_COLORS = [
    "#53BDEB",
    "#E542A3",
    "#F0B330",
    "#8F72DA",
    "#7FBB49",
    "#DE5C9B",
    "#2CA5E0",
    "#F05C48",
]

interface ChatBubbleProps {
    message: string
    author: string
    date: string
    highlight?: string
}

interface ViewerState {
    type: "image" | "video"
    src: string
}

// Simple hash function to generate a number based on the author's name
const generateHash = (input: string) => {
    let hash = 0
    for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i)
        hash = (hash << 5) - hash + char
        hash = hash & hash // Convert to 32bit integer
    }
    return Math.abs(hash)
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, author, date, highlight }) => {
    const { accountName, senderBubbles } = useChatPreferences()
    const sender = senderBubbles && author === accountName
    const authorColor =
        AUTHOR_COLORS[generateHash(author) % AUTHOR_COLORS.length]
    const media = message.trim()
    const mediaType = detectMediaType(message)
    const [viewer, setViewer] = useState<ViewerState | null>(null)

    const openViewer = (type: ViewerState["type"], src: string) =>
        setViewer({ type, src })

    const time = (
        <small className="text-[10px] leading-none opacity-60">
            {formatChatTime(date)}
        </small>
    )

    const incomingAuthor =
        !sender && mediaType !== "sticker" ? (
            <span
                className="absolute left-2 top-2 text-xs font-semibold opacity-90 drop-shadow"
                style={{ color: authorColor }}
            >
                {author}
            </span>
        ) : null

    return (
        <div
            className={`flex items-start gap-2.5 ${sender ? "justify-end" : ""}`}
        >
            {!sender && (
                <Avatar className="mt-1 h-8 w-8 shrink-0">
                    <AvatarImage src="/placeholder-user.jpg" alt={author} />
                    <AvatarFallback>
                        {author[0]?.toUpperCase()}
                    </AvatarFallback>
                </Avatar>
            )}
            {mediaType === "sticker" ? (
                <div
                    className={`flex max-w-[75%] flex-col gap-1 ${
                        sender ? "items-end" : "items-start"
                    }`}
                >
                    <button
                        type="button"
                        className="cursor-zoom-in"
                        onClick={() => openViewer("image", media)}
                    >
                        <Image
                            src={media}
                            alt={`Sticker from ${author}`}
                            width={0}
                            height={0}
                            sizes="112px"
                            style={{
                                width: "auto",
                                height: "auto",
                                maxWidth: "112px",
                            }}
                            unoptimized
                        />
                    </button>
                    {time}
                </div>
            ) : mediaType === "image" ? (
                <div
                    className={`relative max-w-[75%] overflow-hidden rounded-xl shadow-sm ${
                        sender ? "bg-bubble-out" : "bg-bubble-in"
                    }`}
                >
                    {incomingAuthor}
                    <button
                        type="button"
                        className="block cursor-zoom-in"
                        onClick={() => openViewer("image", media)}
                    >
                        <Image
                            src={media}
                            alt={`Image from ${author}`}
                            width={0}
                            height={0}
                            sizes="(max-width: 768px) 75vw, 320px"
                            style={{
                                width: "auto",
                                height: "auto",
                                maxWidth: "320px",
                            }}
                            className="block"
                            unoptimized
                        />
                    </button>
                    <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] leading-none text-white">
                        {formatChatTime(date)}
                    </span>
                </div>
            ) : mediaType === "video" ? (
                <div
                    className={`max-w-[75%] overflow-hidden rounded-xl shadow-sm ${
                        sender ? "bg-bubble-out" : "bg-bubble-in"
                    }`}
                >
                    <div className="relative">
                        {incomingAuthor}
                        <video
                            controls
                            src={media}
                            className="block max-w-[320px]"
                        />
                        <button
                            type="button"
                            className="absolute right-2 top-2 rounded-full bg-black/50 p-1 text-white transition-colors hover:bg-black/70"
                            onClick={() => openViewer("video", media)}
                        >
                            <Maximize2 className="h-4 w-4" />
                            <span className="sr-only">Open video larger</span>
                        </button>
                    </div>
                    <div className="px-2 pb-1 pt-0.5 text-right leading-none">
                        {time}
                    </div>
                </div>
            ) : mediaType === "audio" ? (
                <div
                    className={`relative max-w-[75%] rounded-xl px-2 py-2 shadow-sm ${
                        sender ? "bg-bubble-out" : "bg-bubble-in"
                    }`}
                >
                    {incomingAuthor}
                    <audio controls src={media} className="h-10 w-64 max-w-full" />
                    <div className="mt-1 text-right leading-none">{time}</div>
                </div>
            ) : (
                <div
                    className={`max-w-[75%] px-3 py-2 text-sm shadow-sm ${
                        sender
                            ? "rounded-2xl rounded-tr-none bg-bubble-out"
                            : "rounded-2xl rounded-tl-none bg-bubble-in"
                    }`}
                >
                    {!sender && (
                        <p
                            className="mb-0.5 text-xs font-semibold"
                            style={{ color: authorColor }}
                        >
                            {author}
                        </p>
                    )}
                    <div className="whitespace-pre-wrap break-words">
                        {message.split("\n").map((line, index) => (
                            <React.Fragment key={index}>
                                {line.startsWith("http") ? (
                                    <a
                                        href={line}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="break-all underline"
                                    >
                                        {line}
                                    </a>
                                ) : highlight ? (
                                    splitOnQuery(line, highlight).map(
                                        (segment, position) =>
                                            segment.match ? (
                                                <mark
                                                    key={position}
                                                    className="rounded-sm bg-yellow-200 text-inherit dark:bg-yellow-500/40"
                                                >
                                                    {segment.text}
                                                </mark>
                                            ) : (
                                                <span key={position}>
                                                    {segment.text}
                                                </span>
                                            )
                                    )
                                ) : (
                                    line
                                )}
                                <br />
                            </React.Fragment>
                        ))}
                    </div>
                    <div className="mt-1 text-right leading-none">{time}</div>
                </div>
            )}
            <MediaViewer
                src={viewer?.src ?? ""}
                type={viewer?.type ?? "image"}
                open={viewer !== null}
                onOpenChange={(open) => {
                    if (!open) setViewer(null)
                }}
            />
        </div>
    )
}

export default ChatBubble

import ChatWindow from "@/components/chat/ChatWindow";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const INITIAL_WINDOW = 100;
const DEEP_LINK_CONTEXT_AFTER = 50;
const MAX_WINDOW_LIMIT = 200;

type WindowedMessage = {
    index: number
    author: string
    content: string
    date: string
}

type ChatWindowResponse = {
    chatId: string
    chatName: string
    totalMessages: number
    totalAttachments: number
    messages: WindowedMessage[]
    hasMore: boolean
}

async function getChatMessages(
    id: string,
    before?: number,
    limit: number = INITIAL_WINDOW
): Promise<ChatWindowResponse> {
    const apiUrl = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';
    const params = new URLSearchParams({ limit: String(limit) })
    if (before !== undefined) {
        params.set('before', String(before))
    }
    const res = await fetch(`${apiUrl}/chats/${id}/messages?${params}`, { cache: 'no-store' });
    if (!res.ok) {
        throw new Error('Failed to fetch messages');
    }
    return res.json();
}

export default async function ChatDetails({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>
    searchParams: Promise<{ q?: string; m?: string }>
}) {
    const { id } = await params
    const { q, m } = await searchParams

    const query =
        typeof q === "string" && q.trim().length > 0 ? q.trim() : undefined
    const messageIndex =
        typeof m === "string" && /^\d+$/.test(m) ? Number(m) : undefined

    // Deep link into a specific message: load a window containing it (with
    // some context after it); the server clamps indexes past the end, which
    // falls back to the newest window.
    const before =
        messageIndex !== undefined
            ? messageIndex + DEEP_LINK_CONTEXT_AFTER + 1
            : undefined

    const limit =
        messageIndex !== undefined
            ? Math.min(INITIAL_WINDOW + DEEP_LINK_CONTEXT_AFTER, MAX_WINDOW_LIMIT)
            : INITIAL_WINDOW
    const chat = await getChatMessages(id, before, limit)

    return (
        <>
            {/* 4.0625rem = nav bar height (h-16 + bottom border): the page
                must never scroll; only the conversation area scrolls. */}
            <div className="h-[calc(100dvh-4.0625rem)] overflow-hidden">
                <div className="container mx-auto flex h-full flex-col p-10">
                    <ChatWindow
                        chatId={chat.chatId}
                        title={chat.chatName}
                        initialMessages={chat.messages}
                        totalMessages={chat.totalMessages}
                        initialQuery={query}
                        initialMessageIndex={messageIndex}
                    />
                </div>
            </div>
        </>
    )
}

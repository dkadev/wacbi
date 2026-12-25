import ChatWindow from "@/components/chat/ChatWindow";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

async function getChat(id: string): Promise<any>{
    const apiUrl = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';
    const res = await fetch(`${apiUrl}/chats/${id}`, { cache: 'no-store' });
    if (!res.ok) {
        throw new Error('Failed to fetch messages');
    }
    const data = await res.json(); // Read the response body once
    return data;
}

export default async function ChatDetails({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const chat = await getChat(id)

    return (
        <>
            <div className="container mx-auto p-10">
                <ChatWindow title={chat.chatName} messages={chat.messages} />
            </div>
        </>
    )
}

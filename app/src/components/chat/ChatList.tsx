'use client'

import { Chat, columns } from "@/components/chat/ChatModel"
import { ChatTable } from "@/components/chat/ChatTable"
import { useEffect, useState } from 'react';

async function getChats(): Promise<Chat[]> {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';
    const response = await fetch(`${apiUrl}/chats`)
    const data = await response.json()
    return data
}

export default function ChatList() {
    const [chats, setChats] = useState<Chat[]>([]);

    useEffect(() => {
        const refresh = () => {
            getChats().then(data => setChats(data));
        };
        refresh();
        window.addEventListener("chats:updated", refresh);
        return () => window.removeEventListener("chats:updated", refresh);
    }, []);

    return <ChatTable columns={columns} data={chats} />
}
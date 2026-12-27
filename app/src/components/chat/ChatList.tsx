'use client'

import type { ColumnFiltersState } from "@tanstack/react-table"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from 'react';

import { Chat, columns } from "@/components/chat/ChatModel"
import { ChatTable } from "@/components/chat/ChatTable"
import {
    parseChatFilters,
    serializeChatFilters,
} from "@/lib/chat-filters"

async function getChats(query: string): Promise<Chat[]> {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';
    const url = query ? `${apiUrl}/chats?${query}` : `${apiUrl}/chats`
    const response = await fetch(url)
    const data = await response.json()
    return data
}

const FILTER_DEBOUNCE_MS = 300

export default function ChatList() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const [chats, setChats] = useState<Chat[]>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(
        () => parseChatFilters(searchParams.toString())
    );
    const queryRef = useRef("")
    const lastServerQueryRef = useRef<string | null>(null)
    const firstRenderRef = useRef(true)
    const fetchSeqRef = useRef(0)

    const loadChats = useCallback((query: string) => {
        const seq = ++fetchSeqRef.current
        getChats(query).then((data) => {
            if (seq === fetchSeqRef.current) {
                setChats(data)
            }
        })
    }, [])

    useEffect(() => {
        const serverQuery = serializeChatFilters(columnFilters)
        const urlQuery = serializeChatFilters(columnFilters, true)
        queryRef.current = serverQuery
        if (firstRenderRef.current) {
            firstRenderRef.current = false
            lastServerQueryRef.current = serverQuery
            return
        }
        const timer = setTimeout(() => {
            router.replace(urlQuery ? `${pathname}?${urlQuery}` : pathname)
            if (serverQuery !== lastServerQueryRef.current) {
                lastServerQueryRef.current = serverQuery
                loadChats(serverQuery)
            }
        }, FILTER_DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [columnFilters, pathname, router, loadChats])

    useEffect(() => {
        const refresh = () => loadChats(queryRef.current)
        refresh()
        window.addEventListener("chats:updated", refresh);
        return () => window.removeEventListener("chats:updated", refresh);
    }, [loadChats])

    return (
        <ChatTable
            columns={columns}
            data={chats}
            columnFilters={columnFilters}
            onColumnFiltersChange={setColumnFilters}
        />
    )
}

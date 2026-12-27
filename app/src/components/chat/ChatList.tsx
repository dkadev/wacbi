'use client'

import type { ColumnFiltersState } from "@tanstack/react-table"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from 'react';

import { Chat, columns } from "@/components/chat/ChatModel"
import { ChatTable } from "@/components/chat/ChatTable"
import {
    buildChatsServerQuery,
    buildChatsUrlQuery,
    parseChatFilters,
    parseLimitParam,
    parsePageParam,
    serializeChatFilters,
} from "@/lib/chat-filters"

type ChatsEnvelope = {
    items: Chat[]
    total: number
    page: number
    limit: number
}

async function getChats(query: string): Promise<ChatsEnvelope> {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';
    const response = await fetch(`${apiUrl}/chats?${query}`)
    const data = await response.json()
    if (Array.isArray(data)) {
        return { items: data, total: data.length, page: 1, limit: data.length }
    }
    return data
}

const FILTER_DEBOUNCE_MS = 300

export default function ChatList() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const page = parsePageParam(searchParams.get("page"))
    const limit = parseLimitParam(searchParams.get("limit"))

    const [chats, setChats] = useState<Chat[]>([]);
    const [total, setTotal] = useState(0);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(
        () => parseChatFilters(searchParams.toString())
    );
    const lastServerFilterQueryRef = useRef<string | null>(null)
    const lastUrlFilterQueryRef = useRef<string | null>(null)
    const requestQueryRef = useRef("")
    const firstRenderRef = useRef(true)
    const fetchSeqRef = useRef(0)

    const loadChats = useCallback((query: string) => {
        const seq = ++fetchSeqRef.current
        getChats(query).then((data) => {
            if (seq !== fetchSeqRef.current) {
                return
            }
            setChats(data.items)
            setTotal(data.total)
            const lastPage = Math.max(1, Math.ceil(data.total / data.limit))
            if (data.items.length === 0 && data.page > lastPage) {
                const params = new URLSearchParams(window.location.search)
                params.set("page", String(lastPage))
                params.set("limit", String(data.limit))
                router.replace(`${pathname}?${params.toString()}`)
            }
        })
    }, [pathname, router])

    const serverQuery = buildChatsServerQuery(
        parseChatFilters(searchParams.toString()),
        page,
        limit
    )

    useEffect(() => {
        requestQueryRef.current = serverQuery
        loadChats(serverQuery)
    }, [serverQuery, loadChats])

    useEffect(() => {
        const serverFilterQuery = serializeChatFilters(columnFilters)
        const urlFilterQuery = serializeChatFilters(columnFilters, true)
        if (firstRenderRef.current) {
            firstRenderRef.current = false
            lastServerFilterQueryRef.current = serverFilterQuery
            lastUrlFilterQueryRef.current = urlFilterQuery
            return
        }
        if (
            serverFilterQuery === lastServerFilterQueryRef.current &&
            urlFilterQuery === lastUrlFilterQueryRef.current
        ) {
            return
        }
        const timer = setTimeout(() => {
            const serverChanged =
                serverFilterQuery !== lastServerFilterQueryRef.current
            lastServerFilterQueryRef.current = serverFilterQuery
            lastUrlFilterQueryRef.current = urlFilterQuery
            const currentUrl = new URLSearchParams(window.location.search)
            const targetPage = serverChanged
                ? 1
                : parsePageParam(currentUrl.get("page"))
            router.replace(
                `${pathname}?${buildChatsUrlQuery(columnFilters, targetPage, limit)}`
            )
        }, FILTER_DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [columnFilters, limit, pathname, router])

    useEffect(() => {
        const refresh = () => loadChats(requestQueryRef.current)
        window.addEventListener("chats:updated", refresh);
        return () => window.removeEventListener("chats:updated", refresh);
    }, [loadChats])

    const handlePageChange = useCallback(
        (nextPage: number) => {
            router.replace(
                `${pathname}?${buildChatsUrlQuery(columnFilters, nextPage, limit)}`
            )
        },
        [columnFilters, limit, pathname, router]
    )

    const handleLimitChange = useCallback(
        (nextLimit: number) => {
            router.replace(
                `${pathname}?${buildChatsUrlQuery(columnFilters, 1, nextLimit)}`
            )
        },
        [columnFilters, pathname, router]
    )

    return (
        <ChatTable
            columns={columns}
            data={chats}
            total={total}
            page={page}
            limit={limit}
            columnFilters={columnFilters}
            onColumnFiltersChange={setColumnFilters}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
        />
    )
}

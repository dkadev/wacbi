"use client"

import * as React from "react"
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react"
import type {
    ColumnFiltersState,
    ColumnOrderState,
    ColumnSizingState,
    ColumnVisibilityState,
    RowSelectionState,
    SortingState,
} from "@tanstack/react-table"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useAppTable } from "@/hooks/table"
import { useLocalStorage } from "@/hooks/use-local-storage"
import type { Chat } from "@/components/chat/ChatModel"
import { columns } from "@/components/chat/ChatModel"
import ChatTable from "@/components/chat/ChatTable"
import {
    buildChatsServerQuery,
    buildChatsUrlQuery,
    parseChatFilters,
    parseLimitParam,
    parsePageParam,
    parseSortParam,
    serializeChatFilters,
    SORT_FIELDS,
    type ChatsSort,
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

// Persisted chats table view state (see chat-table-view spec).
type ChatTableViewState = {
    columnVisibility: ColumnVisibilityState
    columnOrder: ColumnOrderState
    columnSizing: ColumnSizingState
}

const VIEW_STORAGE_KEY = "chats-table-view-v1"
const DEFAULT_VIEW: ChatTableViewState = {
    columnVisibility: {},
    columnOrder: [
        "select",
        "chatName",
        "dateFirstMessage",
        "dateLastMessage",
        "totalMessages",
        "totalAttachments",
        "participants",
        "actions",
    ],
    columnSizing: {},
}

function sortToState(sort: ChatsSort): SortingState {
    return sort ? [{ id: sort.field, desc: sort.order === "desc" }] : []
}

function stateToSort(sorting: SortingState): ChatsSort {
    const first = sorting[0]
    if (!first) return null
    const field = SORT_FIELDS.find((candidate) => candidate === first.id)
    if (!field) return null
    return { field, order: first.desc ? "desc" : "asc" }
}

const FILTER_DEBOUNCE_MS = 300

export default function ChatList() {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const page = parsePageParam(searchParams.get("page"))
    const limit = parseLimitParam(searchParams.get("limit"))
    const urlSort = parseSortParam(
        searchParams.get("sort"),
        searchParams.get("order")
    )

    const [chats, setChats] = useState<Chat[]>([]);
    const [total, setTotal] = useState(0);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(
        () => parseChatFilters(searchParams.toString())
    );
    // The global search feeds the existing server-side `name` param.
    const [globalFilter, setGlobalFilter] = useState<string>(
        () => searchParams.get("name") ?? ""
    );
    const [sorting, setSorting] = useState<SortingState>(() =>
        sortToState(urlSort)
    );
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [view, setView] = useLocalStorage<ChatTableViewState>(
        VIEW_STORAGE_KEY,
        DEFAULT_VIEW
    );
    const [chatToDelete, setChatToDelete] = useState<Chat | null>(null)
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

    const lastViewQueryRef = useRef<string | null>(null)
    const lastFiltersSignatureRef = useRef<string | null>(null)
    const requestQueryRef = useRef("")
    const firstRenderRef = useRef(true)
    const fetchSeqRef = useRef(0)

    const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"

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
        limit,
        urlSort,
        searchParams.get("name") ?? ""
    )

    useEffect(() => {
        requestQueryRef.current = serverQuery
        loadChats(serverQuery)
    }, [serverQuery, loadChats])

    // Filter, sort, and search changes write through to the URL (debounced)
    // and reset the table to page 1; page/size changes keep the query.
    useEffect(() => {
        const viewQuery = JSON.stringify([
            serializeChatFilters(columnFilters),
            stateToSort(sorting),
            globalFilter,
        ])
        if (firstRenderRef.current) {
            firstRenderRef.current = false
            lastViewQueryRef.current = viewQuery
            lastFiltersSignatureRef.current = JSON.stringify([
                serializeChatFilters(columnFilters),
                globalFilter,
            ])
            return
        }
        if (viewQuery === lastViewQueryRef.current) {
            return
        }
        const filtersChanged =
            JSON.stringify([
                serializeChatFilters(columnFilters),
                globalFilter,
            ]) !== lastFiltersSignatureRef.current
        if (filtersChanged) {
            // Rows the user can no longer see must not be deleted invisibly.
            setRowSelection({})
        }
        lastViewQueryRef.current = viewQuery
        lastFiltersSignatureRef.current = JSON.stringify([
            serializeChatFilters(columnFilters),
            globalFilter,
        ])
        const timer = setTimeout(() => {
            const currentUrl = new URLSearchParams(window.location.search)
            const targetPage = filtersChanged
                ? 1
                : parsePageParam(currentUrl.get("page"))
            router.replace(
                `${pathname}?${buildChatsUrlQuery(
                    columnFilters,
                    targetPage,
                    limit,
                    stateToSort(sorting),
                    globalFilter
                )}`
            )
        }, FILTER_DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [
        columnFilters,
        sorting,
        globalFilter,
        limit,
        pathname,
        router,
    ])

    useEffect(() => {
        const refresh = () => loadChats(requestQueryRef.current)
        window.addEventListener("chats:updated", refresh);
        return () => window.removeEventListener("chats:updated", refresh);
    }, [loadChats])

    const handlePageChange = useCallback(
        (nextPage: number) => {
            router.replace(
                `${pathname}?${buildChatsUrlQuery(
                    columnFilters,
                    nextPage,
                    limit,
                    stateToSort(sorting),
                    globalFilter
                )}`
            )
        },
        [columnFilters, sorting, globalFilter, limit, pathname, router]
    )

    const handleLimitChange = useCallback(
        (nextLimit: number) => {
            router.replace(
                `${pathname}?${buildChatsUrlQuery(
                    columnFilters,
                    1,
                    nextLimit,
                    stateToSort(sorting),
                    globalFilter
                )}`
            )
        },
        [columnFilters, sorting, globalFilter, pathname, router]
    )

    const handleDelete = useCallback(async () => {
        if (!chatToDelete) return
        try {
            const response = await fetch(`${apiUrl}/chats/${chatToDelete._id}`, {
                method: "DELETE",
            })
            if (!response.ok) {
                throw new Error("Failed to delete chat")
            }
            setChatToDelete(null)
            window.dispatchEvent(new Event("chats:updated"))
        } catch (error) {
            console.error("Error deleting chat:", error)
        }
    }, [apiUrl, chatToDelete, setChatToDelete])

    const selectedIds = Object.keys(rowSelection).filter(
        (id) => rowSelection[id]
    )

    const handleBulkDelete = useCallback(async () => {
        if (selectedIds.length === 0) return
        try {
            const response = await fetch(`${apiUrl}/chats`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: selectedIds }),
            })
            if (!response.ok) {
                throw new Error("Failed to delete chats")
            }
            setRowSelection({})
            window.dispatchEvent(new Event("chats:updated"))
        } catch (error) {
            console.error("Error deleting chats:", error)
        }
    }, [apiUrl, selectedIds, setRowSelection])

    const table = useAppTable(
        {
            key: "chats-table",
            columns,
            data: chats,
            manualSorting: true,
            manualPagination: true,
            manualFiltering: true,
            state: {
                columnFilters,
                globalFilter,
                sorting,
                rowSelection,
                columnVisibility: view.columnVisibility,
                columnOrder: view.columnOrder,
                columnSizing: view.columnSizing,
            },
            onColumnFiltersChange: setColumnFilters,
            onGlobalFilterChange: (value) =>
                setGlobalFilter(String(value ?? "")),
            onSortingChange: (updater) =>
                setSorting(
                    typeof updater === "function"
                        ? updater(sorting)
                        : updater
                ),
            onRowSelectionChange: setRowSelection,
            onColumnVisibilityChange: (updater) =>
                setView((prev) => ({
                    ...prev,
                    columnVisibility:
                        typeof updater === "function"
                            ? updater(prev.columnVisibility)
                            : updater,
                })),
            onColumnOrderChange: (updater) =>
                setView((prev) => ({
                    ...prev,
                    columnOrder:
                        typeof updater === "function"
                            ? updater(prev.columnOrder)
                            : updater,
                })),
            onColumnSizingChange: (updater) =>
                setView((prev) => ({
                    ...prev,
                    columnSizing:
                        typeof updater === "function"
                            ? updater(prev.columnSizing)
                            : updater,
                })),
            meta: {
                openDeleteDialog: (chat: Chat) => setChatToDelete(chat),
            },
            initialState: {
                columnPinning: { start: ["select"], end: ["actions"] },
            },
        }
    )

    return (
        <ChatTable
            table={table}
            total={total}
            page={page}
            limit={limit}
            selectedCount={selectedIds.length}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            chatToDelete={chatToDelete}
            onDeleteDialogChange={setChatToDelete}
            onDeleteConfirm={handleDelete}
            onBulkDeleteOpenChange={setBulkDeleteOpen}
            bulkDeleteOpen={bulkDeleteOpen}
            onBulkDeleteConfirm={handleBulkDelete}
        />
    )
}

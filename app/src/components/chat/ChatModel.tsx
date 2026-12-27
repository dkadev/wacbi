"use client"

import { ColumnDef, ColumnMeta, RowData } from "@tanstack/react-table"
import { MoreHorizontal, Trash } from "lucide-react"

import Link from "next/link"

import { Button } from "@/components/ui/button"

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// This type is used to define the shape of our data.
// You can use a Zod schema here if you want.
export type Chat = {
    _id: string
    chatName: string
    dateFirstMessage: string
    dateLastMessage: string
    firstMessageAt?: string
    lastMessageAt?: string
    participants?: string[]
    totalMessages: number
    totalAttachments: number
}

declare module "@tanstack/react-table" {
    interface ColumnMeta<TData extends RowData, TValue> {
        filter?: "date" | "participants"
    }
}

// Date-range and participant filters are evaluated server-side; rows arriving
// from the API are already filtered, so these columns must not filter again.
const passthroughFilter = () => true

export interface ChatTableMeta {
    openDeleteDialog: (chat: Chat) => void
}

export const columns: ColumnDef<Chat>[] = [
    {
        accessorKey: "chatName",
        header: "Name",
        cell: ({ row }) => (
            <Link
                href={`/chats/${row.original._id}`}
                className="font-medium hover:underline"
            >
                {row.original.chatName}
            </Link>
        ),
    },
    {
        accessorKey: "dateFirstMessage",
        header: "First message",
        filterFn: passthroughFilter,
        meta: { filter: "date" },
    },
    {
        accessorKey: "dateLastMessage",
        header: "Last message",
        filterFn: passthroughFilter,
        meta: { filter: "date" },
    },
    {
        accessorKey: "totalMessages",
        header: "Messages",
    },
    {
        accessorKey: "totalAttachments",
        header: "Attachments",
    },
    {
        accessorKey: "participants",
        header: "Participants",
        cell: ({ row }) => (row.original.participants ?? []).join(", "),
        filterFn: passthroughFilter,
        meta: { filter: "participants" },
    },
    {
        id: "actions",
        cell: ({ row, table }) => {
            const chat = row.original
            const meta = table.options.meta as ChatTableMeta | undefined

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        align="center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem
                            onClick={() =>
                                navigator.clipboard.writeText(String(chat._id))
                            }
                        >
                            Copy ID
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onSelect={(e) => {
                                e.preventDefault()
                                meta?.openDeleteDialog(chat)
                            }}
                        >
                            <Trash className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )
        },
    },
]

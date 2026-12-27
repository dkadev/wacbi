"use client"

import { MoreHorizontal, Trash } from "lucide-react"
import Link from "next/link"

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
    createAppColumnHelper,
    useCellContext,
    useTableContext,
} from "@/hooks/table"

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

export interface ChatTableMeta {
    openDeleteDialog: (chat: Chat) => void
}

function ActionsCell(): React.ReactNode {
    const cell = useCellContext()
    const table = useTableContext()
    const chat = cell.row.original as Chat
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
}

function NameCell(): React.ReactNode {
    const cell = useCellContext<string>()
    return (
        <Link
            href={`/chats/${cell.row.original._id}`}
            className="font-medium hover:underline"
        >
            {cell.getValue()}
        </Link>
    )
}

function ParticipantsCell(): React.ReactNode {
    const cell = useCellContext<string[]>()
    const participants = cell.getValue() ?? []
    return <>{participants.join(", ")}</>
}

const columnHelper = createAppColumnHelper<Chat>()

export const columns = columnHelper.columns([
    columnHelper.display({
        id: "select",
        header: ({ header }) => <header.SelectAllHeader />,
        cell: ({ cell }) => <cell.SelectCell />,
        maxSize: 40,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
    }),
    columnHelper.accessor("chatName", {
        id: "chatName",
        header: ({ header }) => <header.ColumnHeader />,
        cell: () => <NameCell />,
        meta: { label: "Name" },
    }),
    columnHelper.accessor("dateFirstMessage", {
        id: "dateFirstMessage",
        header: ({ header }) => <header.ColumnHeader />,
        cell: ({ cell }) => <cell.TextCell />,
        meta: { label: "First message", filter: "date" },
    }),
    columnHelper.accessor("dateLastMessage", {
        id: "dateLastMessage",
        header: ({ header }) => <header.ColumnHeader />,
        cell: ({ cell }) => <cell.TextCell />,
        meta: { label: "Last message", filter: "date" },
    }),
    columnHelper.accessor("totalMessages", {
        id: "totalMessages",
        header: ({ header }) => <header.ColumnHeader />,
        cell: ({ cell }) => <cell.TextCell />,
        meta: { label: "Messages" },
    }),
    columnHelper.accessor("totalAttachments", {
        id: "totalAttachments",
        header: ({ header }) => <header.ColumnHeader />,
        cell: ({ cell }) => <cell.TextCell />,
        meta: { label: "Attachments" },
    }),
    columnHelper.accessor("participants", {
        id: "participants",
        header: ({ header }) => <header.ColumnHeader />,
        cell: () => <ParticipantsCell />,
        meta: { label: "Participants", filter: "participants" },
    }),
    columnHelper.display({
        id: "actions",
        enableHiding: false,
        cell: () => <ActionsCell />,
        maxSize: 40,
        enableResizing: false,
    }),
])

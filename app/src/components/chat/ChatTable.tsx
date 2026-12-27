"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import {
    ColumnDef,
    ColumnFiltersState,
    OnChangeFn,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    useReactTable,
} from "@tanstack/react-table"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { Filter } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

import ChatSearch from "@/components/chat/ChatSearch"
import ChatUpload from "@/components/chat/ChatUpload"
import ChatDateFilter from "@/components/chat/ChatDateFilter"
import ChatParticipantsFilter from "@/components/chat/ChatParticipantsFilter"
import { Chat } from "@/components/chat/ChatModel"

interface ChatTableProps {
    columns: ColumnDef<Chat>[]
    data: Chat[]
    columnFilters: ColumnFiltersState
    onColumnFiltersChange: OnChangeFn<ColumnFiltersState>
}

export function ChatTable({
    columns,
    data,
    columnFilters,
    onColumnFiltersChange,
}: ChatTableProps) {
    const router = useRouter()
    const [chatToDelete, setChatToDelete] = React.useState<Chat | null>(null)

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        onColumnFiltersChange,
        getFilteredRowModel: getFilteredRowModel(),
        state: {
            columnFilters,
        },
        meta: {
            openDeleteDialog: (chat: Chat) => setChatToDelete(chat),
        },
    })

    const handleDelete = async () => {
        if (!chatToDelete) return
        const apiUrl =
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"
        try {
            const response = await fetch(
                `${apiUrl}/chats/${chatToDelete._id}`,
                {
                    method: "DELETE",
                }
            )
            if (!response.ok) {
                throw new Error("Failed to delete chat")
            }
            setChatToDelete(null)
            window.dispatchEvent(new Event("chats:updated"))
        } catch (error) {
            console.error("Error deleting chat:", error)
        }
    }

    return (
        <>
            <div className="flex place-content-between py-4">
                <ChatSearch table={table} />
                <ChatUpload />
            </div>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    const filter =
                                        header.column.columnDef.meta?.filter
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder ? null : (
                                                <div className="flex items-center justify-between gap-1">
                                                    {flexRender(
                                                        header.column
                                                            .columnDef
                                                            .header,
                                                        header.getContext()
                                                    )}
                                                    {filter && (
                                                        <Popover>
                                                            <PopoverTrigger
                                                                asChild
                                                            >
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className={
                                                                        "h-6 w-6 shrink-0 p-0" +
                                                                        (header.column.getFilterValue() !=
                                                                        null
                                                                            ? " bg-accent text-accent-foreground"
                                                                            : " text-muted-foreground")
                                                                    }
                                                                >
                                                                    <span className="sr-only">
                                                                        Filter{" "}
                                                                        {
                                                                            header.column.id
                                                                        }
                                                                    </span>
                                                                    <Filter className="h-3.5 w-3.5" />
                                                                </Button>
                                                            </PopoverTrigger>
                                                            <PopoverContent
                                                                align="start"
                                                                className="w-auto p-3"
                                                            >
                                                                {filter ===
                                                                "date" ? (
                                                                    <ChatDateFilter
                                                                        column={
                                                                            header.column
                                                                        }
                                                                    />
                                                                ) : (
                                                                    <ChatParticipantsFilter
                                                                        column={
                                                                            header.column
                                                                        }
                                                                    />
                                                                )}
                                                            </PopoverContent>
                                                        </Popover>
                                                    )}
                                                </div>
                                            )}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    className="cursor-pointer"
                                    data-state={
                                        row.getIsSelected() && "selected"
                                    }
                                    onClick={(e) => {
                                        const target = e.target as HTMLElement
                                        if (target.closest("a, button")) return
                                        router.push(
                                            `/chats/${row.original._id}`
                                        )
                                    }}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    No data.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <AlertDialog
                open={chatToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setChatToDelete(null)
                }}
            >
                <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Are you absolutely sure?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will
                            permanently delete chat and
                            remove related data from database.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>
                            Continue
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

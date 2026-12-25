"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import {
    ColumnDef,
    ColumnFiltersState,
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

import ChatSearch from "@/components/chat/ChatSearch"
import ChatUpload from "@/components/chat/ChatUpload"
import { Chat } from "@/components/chat/ChatModel"

interface ChatTableProps {
    columns: ColumnDef<Chat>[]
    data: Chat[]
}

export function ChatTable({ columns, data }: ChatTableProps) {
    const router = useRouter()
    const [columnFilters, setColumnFilters] =
        React.useState<ColumnFiltersState>([])
    const [chatToDelete, setChatToDelete] = React.useState<Chat | null>(null)

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        onColumnFiltersChange: setColumnFilters,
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
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                      header.column.columnDef
                                                          .header,
                                                      header.getContext()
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

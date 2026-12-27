"use client"

import * as React from "react"
import type { Column } from "@tanstack/react-table"
import { useRouter } from "next/navigation"
import { ChevronDown, Filter, Trash2 } from "lucide-react"

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"

import { features } from "@/hooks/features"
import type { ChatTableInstance } from "@/hooks/table"
import ChatSearch from "@/components/chat/ChatSearch"
import ChatUpload from "@/components/chat/ChatUpload"
import ChatDateFilter from "@/components/chat/ChatDateFilter"
import ChatParticipantsFilter from "@/components/chat/ChatParticipantsFilter"
import type { Chat, ChatTableMeta } from "@/components/chat/ChatModel"
import { PAGE_SIZE_OPTIONS } from "@/lib/chat-filters"
import { TableDevtools } from "@/components/chat/table-devtools"
import { cn } from "@/lib/utils"

type PageItem = number | "start-ellipsis" | "end-ellipsis"

function pageItems(current: number, count: number): PageItem[] {
    const wanted = new Set<number>([1, count, current - 1, current, current + 1])
    const pages = [...wanted]
        .filter((p) => p >= 1 && p <= count)
        .sort((a, b) => a - b)
    const items: PageItem[] = []
    let previous = 0
    for (const p of pages) {
        if (previous && p - previous > 1) {
            items.push(previous === 1 ? "start-ellipsis" : "end-ellipsis")
        }
        items.push(p)
        previous = p
    }
    return items
}

interface ChatTableProps {
    table: ChatTableInstance
    total: number
    page: number
    limit: number
    selectedCount: number
    onPageChange: (page: number) => void
    onLimitChange: (limit: number) => void
    chatToDelete: Chat | null
    onDeleteDialogChange: (chat: Chat | null) => void
    onDeleteConfirm: () => void
    bulkDeleteOpen: boolean
    onBulkDeleteOpenChange: (open: boolean) => void
    onBulkDeleteConfirm: () => void
}

function getCommonPinningStyles(
    column: Column<typeof features, Chat>,
    isSelected = false
): React.CSSProperties {
    const isPinned = column.getIsPinned()
    const isLastLeftPinnedColumn =
        isPinned === "start" && column.getIsLastColumn("start")
    const isFirstRightPinnedColumn =
        isPinned === "end" && column.getIsFirstColumn("end")

    return {
        boxShadow: isLastLeftPinnedColumn
            ? "-4px 0 4px -4px var(--border) inset"
            : isFirstRightPinnedColumn
              ? "4px 0 4px -4px var(--border) inset"
              : undefined,
        insetInlineStart:
            isPinned === "start"
                ? `${column.getStart("start")}px`
                : undefined,
        insetInlineEnd:
            isPinned === "end" ? `${column.getAfter("end")}px` : undefined,
        position: isPinned ? "sticky" : "relative",
        background: isSelected
            ? "var(--muted)"
            : isPinned
                ? "var(--background)"
                : undefined,
        zIndex: isPinned ? 1 : 0,
    }
}

export default function ChatTable({
    table,
    total,
    page,
    limit,
    selectedCount,
    onPageChange,
    onLimitChange,
    chatToDelete,
    onDeleteDialogChange,
    onDeleteConfirm,
    bulkDeleteOpen,
    onBulkDeleteOpenChange,
    onBulkDeleteConfirm,
}: ChatTableProps) {
    const router = useRouter()
    const pageCount = Math.max(1, Math.ceil(total / limit))

    return (
        <>
            <table.AppTable>
                <TableDevtools table={table} />
                <div className="flex place-content-between py-4">
                    <ChatSearch table={table} />
                    <ChatUpload />
                </div>
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {selectedCount > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => onBulkDeleteOpenChange(true)}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete {selectedCount}{" "}
                                {selectedCount === 1 ? "chat" : "chats"}
                            </Button>
                        )}
                        <div className="ml-auto flex items-center gap-2">
                            <table.SortList />
                            <table.ViewOptions />
                        </div>
                    </div>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id}>
                                        {headerGroup.headers
                                            .filter(
                                                (header) =>
                                                    header.column.getIsVisible()
                                            )
                                            .map((header) => {
                                                const filterVariant =
                                                    header.column.columnDef
                                                        .meta?.filter
                                                return (
                                                    <table.AppHeader
                                                        header={header}
                                                        key={header.id}
                                                    >
                                                        {(h) => (
                                                            <TableHead
                                                                colSpan={
                                                                    h.colSpan
                                                                }
                                                                className={cn(
                                                                    "relative",
                                                                    {
                                                                        "border-r":
                                                                            h.id !==
                                                                            "actions",
                                                                        "text-center [&>[role=checkbox]]:mx-auto":
                                                                            h.column.id ===
                                                                            "select",
                                                                    }
                                                                )}
                                                                style={{
                                                                    flexGrow:
                                                                        h.getSize(),
                                                                    width: h.getSize(),
                                                                    ...getCommonPinningStyles(
                                                                        h.column
                                                                    ),
                                                                }}
                                                            >
                                                                {h.isPlaceholder
                                                                    ? null: (
                                                                        <div className="flex items-center justify-between gap-1">
                                                                            <h.FlexRender />
                                                                            {filterVariant && (
                                                                                <Popover>
                                                                                    <PopoverTrigger asChild>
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
                                                                                        {filterVariant ===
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
                                                                            <h.ResizeHandle />
                                                                        </div>
                                                                    )}
                                                            </TableHead>
                                                        )}
                                                    </table.AppHeader>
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
                                                row.getIsSelected()
                                                    ? "selected"
                                                    : undefined
                                            }
                                            aria-selected={row.getIsSelected()}
                                            onClick={(e) => {
                                                const target =
                                                    e.target as HTMLElement
                                                if (
                                                    target.closest("a, button")
                                                )
                                                    return
                                                router.push(
                                                    `/chats/${row.original._id}`
                                                )
                                            }}
                                        >
                                            {row.getVisibleCells().map(
                                                (cell) => (
                                                    <table.AppCell
                                                        cell={cell}
                                                        key={cell.id}
                                                    >
                                                        {(c) => (
                                                            <TableCell
                                                                className={cn(
                                                                    c.column
                                                                        .id ===
                                                                        "actions"
                                                                        ? ""
                                                                        : "border-r",
                                                                    c.column
                                                                        .id ===
                                                                        "select" &&
                                                                        "text-center [&>[role=checkbox]]:mx-auto"
                                                                )}
                                                                style={{
                                                                    flexGrow:
                                                                        c.column.getSize(),
                                                                    width: c.column.getSize(),
                                                                    ...getCommonPinningStyles(
                                                                        c.column,
                                                                        row.getIsSelected()
                                                                    ),
                                                                }}
                                                            >
                                                                <c.FlexRender />
                                                            </TableCell>
                                                        )}
                                                    </table.AppCell>
                                                )
                                            )}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell
                                            colSpan={table.getAllColumns().length}
                                            className="h-24 text-center"
                                        >
                                            No data.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span>
                                {total} {total === 1 ? "chat" : "chats"}
                            </span>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8"
                                    >
                                        {limit} / page
                                        <ChevronDown className="ml-1 h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="start">
                                    {PAGE_SIZE_OPTIONS.map((size) => (
                                        <DropdownMenuItem
                                            key={size}
                                            onSelect={() => onLimitChange(size)}
                                        >
                                            {size} / page
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                        <Pagination className="mx-0 w-auto sm:justify-end">
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            if (page > 1) onPageChange(page - 1)
                                        }}
                                        aria-disabled={page <= 1}
                                        className={
                                            page <= 1
                                                ? "pointer-events-none opacity-50"
                                                : undefined
                                        }
                                    />
                                </PaginationItem>
                                {pageItems(page, pageCount).map((item) =>
                                    item === "start-ellipsis" ||
                                    item === "end-ellipsis" ? (
                                        <PaginationItem key={item}>
                                            <PaginationEllipsis />
                                        </PaginationItem>
                                    ) : (
                                        <PaginationItem key={item}>
                                            <PaginationLink
                                                href="#"
                                                isActive={item === page}
                                                onClick={(e) => {
                                                    e.preventDefault()
                                                    onPageChange(item)
                                                }}
                                            >
                                                {item}
                                            </PaginationLink>
                                        </PaginationItem>
                                    )
                                )}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            if (page < pageCount)
                                                onPageChange(page + 1)
                                        }}
                                        aria-disabled={page >= pageCount}
                                        className={
                                            page >= pageCount
                                                ? "pointer-events-none opacity-50"
                                                : undefined
                                        }
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </div>
                </div>
            </table.AppTable>
            <AlertDialog
                open={chatToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) onDeleteDialogChange(null)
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
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault()
                                onDeleteConfirm()
                            }}
                        >
                            Continue
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog
                open={bulkDeleteOpen}
                onOpenChange={onBulkDeleteOpenChange}
            >
                <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Are you absolutely sure?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently
                            delete {selectedCount}{" "}
                            {selectedCount === 1 ? "chat" : "chats"} and remove
                            related data from database.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault()
                                onBulkDeleteOpenChange(false)
                                onBulkDeleteConfirm()
                            }}
                        >
                            Continue
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

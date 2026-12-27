"use client"

import { Subscribe } from "@tanstack/react-table"
import {
    ArrowDown,
    ArrowUp,
    ChevronsUpDown,
    EyeOff,
    Pin,
    PinOff,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useHeaderContext, useTableContext } from "@/hooks/table"
import { cn } from "@/lib/utils"

export function ColumnHeader({
    title,
    className,
}: {
    title?: string
    className?: string
}): React.ReactNode {
    const header = useHeaderContext()
    const table = useTableContext()
    const column = header.column

    const displayTitle = column.columnDef.meta?.label ?? title ?? column.id

    const canSort = column.getCanSort()
    const canHide = column.getCanHide()
    const canPin = column.getCanPin()

    if (!canSort && !canHide && !canPin) {
        return <div className={cn(className)}>{displayTitle}</div>
    }

    return (
        <div className={cn("flex items-center gap-2", className)}>
            <Subscribe
                source={table.store}
                selector={(s) => ({
                    sorting: s.sorting,
                    columnPinning: s.columnPinning,
                })}
            >
                {() => {
                    const sorted = canSort ? column.getIsSorted() : false
                    const pinned = canPin ? column.getIsPinned() : false

                    return (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="group -ml-3 h-8 data-[state=open]:bg-accent"
                                >
                                    <span>{displayTitle}</span>
                                    {sorted === "desc" ? (
                                        <ArrowDown className="ml-2 size-4" />
                                    ) : sorted === "asc" ? (
                                        <ArrowUp className="ml-2 size-4" />
                                    ) : canSort ? (
                                        <ChevronsUpDown className="ml-2 size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[state=open]:opacity-100" />
                                    ) : null}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                                {canSort && (
                                    <>
                                        <DropdownMenuItem
                                            onClick={() =>
                                                column.toggleSorting(false)
                                            }
                                        >
                                            <ArrowUp className="mr-2 size-3.5 text-muted-foreground/70" />
                                            Asc
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() =>
                                                column.toggleSorting(true)
                                            }
                                        >
                                            <ArrowDown className="mr-2 size-3.5 text-muted-foreground/70" />
                                            Desc
                                        </DropdownMenuItem>
                                    </>
                                )}
                                {canPin && (
                                    <>
                                        {canSort ? (
                                            <DropdownMenuSeparator />
                                        ) : null}
                                        <DropdownMenuItem
                                            onClick={() => column.pin("start")}
                                            disabled={pinned === "start"}
                                        >
                                            <Pin className="mr-2 size-3.5 text-muted-foreground/70" />
                                            Pin left
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => column.pin("end")}
                                            disabled={pinned === "end"}
                                        >
                                            <Pin className="mr-2 size-3.5 rotate-180 text-muted-foreground/70" />
                                            Pin right
                                        </DropdownMenuItem>
                                        {pinned ? (
                                            <DropdownMenuItem
                                                onClick={() => column.pin(false)}
                                            >
                                                <PinOff className="mr-2 size-3.5 text-muted-foreground/70" />
                                                Unpin
                                            </DropdownMenuItem>
                                        ) : null}
                                    </>
                                )}
                                {canHide && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={() =>
                                                column.toggleVisibility(false)
                                            }
                                        >
                                            <EyeOff className="mr-2 size-3.5 text-muted-foreground/70" />
                                            Hide
                                        </DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )
                }}
            </Subscribe>
        </div>
    )
}

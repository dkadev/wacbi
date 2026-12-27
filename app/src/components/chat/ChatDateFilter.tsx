"use client"

import * as React from "react"

import type { Column } from "@tanstack/react-table"

import { Input } from "@/components/ui/input"
import type { features } from "@/hooks/features"

import type { Chat } from "@/components/chat/ChatModel"

export type ChatDateFilterValue = {
    from?: string
    to?: string
}

interface ChatDateFilterProps {
    column: Column<typeof features, Chat>
}

const ChatDateFilter: React.FC<ChatDateFilterProps> = ({ column }) => {
    const value = (column.getFilterValue() ?? {}) as ChatDateFilterValue

    const set = (patch: ChatDateFilterValue) => {
        const next = { ...value, ...patch }
        if (!next.from && !next.to) {
            column.setFilterValue(undefined)
        } else {
            column.setFilterValue(next)
        }
    }

    return (
        <div className="flex flex-col gap-1">
            <Input
                type="date"
                aria-label="From date"
                className="h-7 w-32 px-2 text-xs"
                value={value.from ?? ""}
                onChange={(event) => set({ from: event.target.value || undefined })}
            />
            <Input
                type="date"
                aria-label="To date"
                className="h-7 w-32 px-2 text-xs"
                value={value.to ?? ""}
                onChange={(event) => set({ to: event.target.value || undefined })}
            />
        </div>
    )
}

export default ChatDateFilter

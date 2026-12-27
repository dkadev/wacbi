"use client"

import * as React from "react"

import type { Column } from "@tanstack/react-table"
import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { Chat } from "@/components/chat/ChatModel"

export type ChatParticipantsFilterValue = {
    values: string[]
    mode: "any" | "all"
}

interface ChatParticipantsFilterProps {
    column: Column<Chat, unknown>
}

interface ParticipantOption {
    name: string
    chatCount: number
}

const ChatParticipantsFilter: React.FC<ChatParticipantsFilterProps> = ({
    column,
}) => {
    const value = (column.getFilterValue() ?? {}) as ChatParticipantsFilterValue
    const [options, setOptions] = React.useState<ParticipantOption[]>([])

    React.useEffect(() => {
        const apiUrl =
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"
        let active = true
        fetch(`${apiUrl}/chats/facets/participants`)
            .then((response) => response.json())
            .then((data: ParticipantOption[]) => {
                if (active) setOptions(data)
            })
            .catch((error) =>
                console.error("Error fetching participants:", error)
            )
        return () => {
            active = false
        }
    }, [])

    const selected = value.values ?? []
    const mode = value.mode ?? "any"

    const commit = (values: string[], nextMode: "any" | "all") => {
        if (values.length === 0) {
            column.setFilterValue(undefined)
        } else {
            column.setFilterValue({ values, mode: nextMode })
        }
    }

    const toggle = (name: string) => {
        commit(
            selected.includes(name)
                ? selected.filter((item) => item !== name)
                : [...selected, name],
            mode
        )
    }

    return (
        <div className="w-56">
            <div className="mb-2 flex gap-1">
                {(["any", "all"] as const).map((optionMode) => (
                    <Button
                        key={optionMode}
                        size="sm"
                        variant={mode === optionMode ? "default" : "outline"}
                        className="h-6 flex-1 text-xs uppercase"
                        onClick={() => commit(selected, optionMode)}
                    >
                        {optionMode}
                    </Button>
                ))}
            </div>
            <div className="max-h-56 overflow-y-auto">
                {options.map((option) => (
                    <button
                        key={option.name}
                        type="button"
                        onClick={() => toggle(option.name)}
                        className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-accent"
                    >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border">
                            {selected.includes(option.name) && (
                                <Check className="h-3 w-3" />
                            )}
                        </span>
                        <span className="truncate">{option.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">
                            {option.chatCount}
                        </span>
                    </button>
                ))}
                {options.length === 0 && (
                    <div className="px-2 py-1 text-sm text-muted-foreground">
                        No participants
                    </div>
                )}
            </div>
            {selected.length > 0 && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1 h-7 w-full text-xs"
                    onClick={() => commit([], mode)}
                >
                    Clear
                </Button>
            )}
        </div>
    )
}

export default ChatParticipantsFilter

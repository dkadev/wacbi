"use client"

import * as React from "react"

import type { Column } from "@tanstack/react-table"
import { Filter } from "lucide-react"

import {
    Faceted,
    FacetedContent,
    FacetedEmpty,
    FacetedGroup,
    FacetedItem,
    FacetedList,
    FacetedTrigger,
} from "@/components/ui/faceted"
import { Button } from "@/components/ui/button"
import type { features } from "@/hooks/features"

import type { Chat } from "@/components/chat/ChatModel"

export type ChatParticipantsFilterValue = {
    values: string[]
    mode: "any" | "all"
}

interface ChatParticipantsFilterProps {
    column: Column<typeof features, Chat>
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

    return (
        <Faceted
            multiple
            value={selected}
            onValueChange={(values) => commit(values ?? [], mode)}
        >
            <FacetedTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 shrink-0 p-0"
                    aria-label="Filter participants"
                >
                    <Filter className="h-3.5 w-3.5" />
                </Button>
            </FacetedTrigger>
            <FacetedContent className="w-56">
                <div className="flex gap-1 p-2">
                    {(["any", "all"] as const).map((optionMode) => (
                        <Button
                            key={optionMode}
                            size="sm"
                            variant={mode === optionMode ? "default" : "outline"}
                            className="h-6 flex-1 text-xs uppercase"
                            onClick={(event) => {
                                event.stopPropagation()
                                commit(selected, optionMode)
                            }}
                        >
                            {optionMode}
                        </Button>
                    ))}
                </div>
                <FacetedList>
                    <FacetedEmpty>No participants</FacetedEmpty>
                    <FacetedGroup>
                        {options.map((option) => (
                            <FacetedItem key={option.name} value={option.name}>
                                <span className="truncate">{option.name}</span>
                                <span className="ml-auto text-xs text-muted-foreground">
                                    {option.chatCount}
                                </span>
                            </FacetedItem>
                        ))}
                    </FacetedGroup>
                </FacetedList>
                {selected.length > 0 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="m-2 h-7 w-[calc(100%-1rem)] text-xs"
                        onClick={() => commit([], mode)}
                    >
                        Clear
                    </Button>
                )}
            </FacetedContent>
        </Faceted>
    )
}

export default ChatParticipantsFilter

"use client"

import { Subscribe } from "@tanstack/react-table"

import { Checkbox } from "@/components/ui/checkbox"
import { useCellContext, useTableContext } from "@/hooks/table"

export function SelectCell(): React.ReactNode {
    const cell = useCellContext()
    const table = useTableContext()
    const row = cell.row

    return (
        <Subscribe source={table.atoms.rowSelection}>
            {() => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    onClick={(event) => event.stopPropagation()}
                    aria-label="Select row"
                    className="translate-y-0.5"
                />
            )}
        </Subscribe>
    )
}

export function TextCell(): React.ReactNode {
    const cell = useCellContext<unknown>()
    const value = cell.getValue()
    return value == null ? null : <>{String(value)}</>
}

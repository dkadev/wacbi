"use client"

import { createTableHook } from "@tanstack/react-table"

import { SelectCell, TextCell } from "@/components/data-table/cell-components"
import { ColumnHeader } from "@/components/data-table/column-header"
import { DataTableSortList } from "@/components/data-table/sort-list"
import { DataTableViewOptions } from "@/components/data-table/view-options"
import {
    ResizeHandle,
    SelectAllHeader,
} from "@/components/data-table/header-components"
import { features } from "@/hooks/features"
import type { Chat } from "@/components/chat/ChatModel"

export const {
    createAppColumnHelper,
    useAppTable,
    useTableContext,
    useCellContext,
    useHeaderContext,
} = createTableHook({
    features,
    defaultColumn: {
        size: 150,
        minSize: 60,
        maxSize: 600,
        filterFn: "passthrough",
    },
    globalFilterFn: "passthrough",
    getRowId: (row: Chat) => row._id,
    enableRowSelection: true,
    manualSorting: true as const,
    manualPagination: true as const,
    manualFiltering: true as const,
    columnResizeMode: "onChange" as const,

    tableComponents: {
        SortList: DataTableSortList,
        ViewOptions: DataTableViewOptions,
    },

    cellComponents: {
        SelectCell,
        TextCell,
    },

    headerComponents: {
        ColumnHeader,
        SelectAllHeader,
        ResizeHandle,
    },
})

export type ChatTableInstance = ReturnType<typeof useAppTable<Chat>>

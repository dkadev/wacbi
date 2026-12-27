"use client"

import {
    columnFacetingFeature,
    columnFilteringFeature,
    columnOrderingFeature,
    columnPinningFeature,
    columnResizingFeature,
    columnSizingFeature,
    columnVisibilityFeature,
    createFacetedRowModel,
    createFacetedUniqueValues,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    globalFilteringFeature,
    metaHelper,
    rowPaginationFeature,
    rowSelectionFeature,
    rowSortingFeature,
    sortFn_alphanumeric,
    sortFn_datetime,
    sortFn_text,
    tableFeatures,
} from "@tanstack/react-table"
import type { FilterFn } from "@tanstack/react-table"

// Column filters and the global search are evaluated server-side; rows
// arriving from the API are already filtered, so this filter fn lets the
// table hold the filter state without applying it to the fetched rows.
const passthroughFilterFn: FilterFn<any, any> = () => true

export interface ChatColumnMeta {
    label?: string
    filter?: "date" | "participants"
}

export const features = tableFeatures({
    rowSortingFeature,
    rowPaginationFeature,
    rowSelectionFeature,
    columnFilteringFeature,
    columnFacetingFeature,
    columnOrderingFeature,
    columnVisibilityFeature,
    columnSizingFeature,
    columnResizingFeature,
    columnPinningFeature,
    globalFilteringFeature,
    columnMeta: metaHelper<ChatColumnMeta>(),
    filteredRowModel: createFilteredRowModel(),
    facetedRowModel: createFacetedRowModel(),
    facetedUniqueValues: createFacetedUniqueValues(),
    paginatedRowModel: createPaginatedRowModel(),
    sortedRowModel: createSortedRowModel(),
    filterFns: { passthrough: passthroughFilterFn },
    sortFns: {
        alphanumeric: sortFn_alphanumeric,
        datetime: sortFn_datetime,
        text: sortFn_text,
    },
})

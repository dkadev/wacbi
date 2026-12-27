"use client"

import { TanStackDevtools } from "@tanstack/react-devtools"
import {
    tableDevtoolsPlugin,
    useTanStackTableDevtools,
} from "@tanstack/react-table-devtools"

export default function TableDevtoolsImpl({ table }: { table: any }) {
    useTanStackTableDevtools(table)
    return <TanStackDevtools plugins={[tableDevtoolsPlugin()]} />
}

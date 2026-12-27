"use client"

import dynamic from "next/dynamic"
import type { ComponentProps } from "react"

const DevtoolsImpl = dynamic(() => import("./table-devtools-impl"), {
    ssr: false,
})

export function TableDevtools(
    props: ComponentProps<typeof DevtoolsImpl>
): React.ReactNode {
    if (process.env.NODE_ENV === "production") return null
    return <DevtoolsImpl {...props} />
}

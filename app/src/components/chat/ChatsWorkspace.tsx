"use client"

import ChatList from "@/components/chat/ChatList"
import GlobalSearchSidebar from "@/components/chat/GlobalSearchSidebar"
import {
    ResizableHandle,
    ResizablePanel,
    ResizablePanelGroup,
} from "@/components/ui/resizable"
import { useMediaQuery } from "@/hooks/use-media-query"

export default function ChatsWorkspace() {
    const isDesktop = useMediaQuery("(min-width: 1024px)")

    if (!isDesktop) {
        return (
            <div className="flex flex-col gap-4">
                <ChatList />
                <div className="rounded-md border">
                    <GlobalSearchSidebar />
                </div>
            </div>
        )
    }

    return (
        <ResizablePanelGroup
            direction="horizontal"
            className="h-[calc(100dvh-13rem)] min-h-96"
        >
            <ResizablePanel defaultSize={72} minSize={40} className="min-h-0 overflow-auto pr-1">
                <ChatList />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={28} minSize={24} className="min-h-0">
                <GlobalSearchSidebar />
            </ResizablePanel>
        </ResizablePanelGroup>
    )
}

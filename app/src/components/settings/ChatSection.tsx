"use client"

import React, { useState, useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    resetChatPreferences,
    setAccountName,
    setSenderBubbles,
    useChatPreferences,
} from "@/lib/chat-preferences"

const emptySubscribe = () => () => {}

export default function ChatSection() {
    const { accountName, senderBubbles } = useChatPreferences()
    const mounted = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    )
    const [nameInput, setNameInput] = useState<string | null>(null)
    const effectiveNameInput = nameInput ?? accountName

    const saveAccountName = () => {
        setAccountName(effectiveNameInput.trim())
        setNameInput(null)
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Chat</CardTitle>
                <CardDescription>
                    Choose which author is you, and whether chats use
                    sender-side bubbles.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <p className="text-sm font-medium">Account name</p>
                    <p className="text-sm text-muted-foreground">
                        Messages from this author render on the sent side.
                        Saving an empty name shows every message as received.
                    </p>
                    <div className="flex max-w-sm items-center gap-2">
                        <Input
                            value={effectiveNameInput}
                            maxLength={100}
                            placeholder="Your name in the chats"
                            onChange={(event) => setNameInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    saveAccountName()
                                }
                            }}
                        />
                        <Button
                            type="button"
                            onClick={saveAccountName}
                            disabled={
                                effectiveNameInput.trim() === accountName
                            }
                        >
                            Save
                        </Button>
                    </div>
                </div>
                <div className="space-y-2">
                    <p className="text-sm font-medium">Sender bubbles</p>
                    <p className="text-sm text-muted-foreground">
                        When off, every message renders with the received
                        style and no side bubbles are shown for anyone.
                    </p>
                    <div
                        className="inline-flex overflow-hidden rounded-md border"
                        role="group"
                        aria-label="Sender bubbles"
                    >
                        <Button
                            type="button"
                            variant={
                                mounted && senderBubbles ? "default" : "ghost"
                            }
                            className="rounded-none"
                            onClick={() => setSenderBubbles(true)}
                        >
                            On
                        </Button>
                        <Button
                            type="button"
                            variant={
                                mounted && !senderBubbles ? "default" : "ghost"
                            }
                            className="rounded-none"
                            onClick={() => setSenderBubbles(false)}
                        >
                            Off
                        </Button>
                    </div>
                </div>
                <div>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={resetChatPreferences}
                    >
                        Reset to defaults
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}

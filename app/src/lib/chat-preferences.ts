"use client"

import { useSyncExternalStore } from "react"

const ACCOUNT_NAME_KEY = "wacbi.accountName"
const SENDER_BUBBLES_KEY = "wacbi.senderBubbles"

const DEFAULT_ACCOUNT_NAME = process.env.NEXT_PUBLIC_ACCOUNT_NAME || ""

const DEFAULT_SENDER_BUBBLES = (() => {
    const value = process.env.NEXT_PUBLIC_SENDER_BUBBLES
    return value !== "false" && value !== "0"
})()

export interface ChatPreferences {
    accountName: string
    senderBubbles: boolean
}

let cachedSnapshot: ChatPreferences | null = null
const listeners = new Set<() => void>()

function readStoredPreferences(): ChatPreferences {
    if (typeof window === "undefined") {
        return {
            accountName: DEFAULT_ACCOUNT_NAME,
            senderBubbles: DEFAULT_SENDER_BUBBLES,
        }
    }
    let accountName = DEFAULT_ACCOUNT_NAME
    let senderBubbles = DEFAULT_SENDER_BUBBLES
    try {
        const storedName = window.localStorage.getItem(ACCOUNT_NAME_KEY)
        if (storedName !== null) {
            accountName = storedName
        }
        const storedBubbles = window.localStorage.getItem(SENDER_BUBBLES_KEY)
        if (storedBubbles === "true" || storedBubbles === "false") {
            senderBubbles = storedBubbles === "true"
        }
    } catch {
        return {
            accountName: DEFAULT_ACCOUNT_NAME,
            senderBubbles: DEFAULT_SENDER_BUBBLES,
        }
    }
    return { accountName, senderBubbles }
}

function getClientSnapshot(): ChatPreferences {
    if (!cachedSnapshot) {
        cachedSnapshot = readStoredPreferences()
    }
    return cachedSnapshot
}

const SERVER_SNAPSHOT: ChatPreferences = {
    accountName: DEFAULT_ACCOUNT_NAME,
    senderBubbles: DEFAULT_SENDER_BUBBLES,
}

function getServerSnapshot(): ChatPreferences {
    return SERVER_SNAPSHOT
}

function notifyListeners(): void {
    cachedSnapshot = null
    for (const listener of listeners) {
        listener()
    }
}

function subscribe(callback: () => void): () => void {
    listeners.add(callback)
    const handleStorage = (event: StorageEvent) => {
        if (
            event.key === null ||
            event.key === ACCOUNT_NAME_KEY ||
            event.key === SENDER_BUBBLES_KEY
        ) {
            notifyListeners()
        }
    }
    window.addEventListener("storage", handleStorage)
    return () => {
        cachedSnapshot = null
        listeners.delete(callback)
        window.removeEventListener("storage", handleStorage)
    }
}

function writeStoredValue(key: string, value: string | null): void {
    try {
        if (value === null) {
            window.localStorage.removeItem(key)
        } else {
            window.localStorage.setItem(key, value)
        }
    } catch {}
}

export function setAccountName(name: string): void {
    writeStoredValue(ACCOUNT_NAME_KEY, name)
    notifyListeners()
}

export function setSenderBubbles(enabled: boolean): void {
    writeStoredValue(SENDER_BUBBLES_KEY, enabled ? "true" : "false")
    notifyListeners()
}

export function resetChatPreferences(): void {
    writeStoredValue(ACCOUNT_NAME_KEY, null)
    writeStoredValue(SENDER_BUBBLES_KEY, null)
    notifyListeners()
}

export function useChatPreferences(): ChatPreferences {
    return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
}

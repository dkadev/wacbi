"use client"

import { useCallback, useSyncExternalStore } from "react"

// JSON values stored under localStorage keys, with a per-key snapshot cache
// and same-tab listeners (same pattern as lib/chat-preferences.ts).
const listenersByKey = new Map<string, Set<() => void>>()
const cacheByKey = new Map<string, { raw: string; value: unknown }>()

function readStored<T>(key: string, initialValue: T): T {
    if (typeof window === "undefined") {
        return initialValue
    }
    let raw: string | null
    try {
        raw = window.localStorage.getItem(key)
    } catch {
        return initialValue
    }
    if (raw === null) {
        return initialValue
    }
    const cached = cacheByKey.get(key)
    if (cached && cached.raw === raw) {
        return cached.value as T
    }
    try {
        const value = JSON.parse(raw) as T
        cacheByKey.set(key, { raw, value })
        return value
    } catch {
        // Corrupt or unreadable state falls back to the default view.
        return initialValue
    }
}

function subscribeKey(key: string, callback: () => void): () => void {
    let listeners = listenersByKey.get(key)
    if (!listeners) {
        listeners = new Set()
        listenersByKey.set(key, listeners)
    }
    listeners.add(callback)
    const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) {
            cacheByKey.delete(key)
            for (const listener of listenersByKey.get(key) ?? []) {
                listener()
            }
        }
    }
    window.addEventListener("storage", handleStorage)
    return () => {
        listeners?.delete(callback)
        window.removeEventListener("storage", handleStorage)
    }
}

function notifyKey(key: string): void {
    cacheByKey.delete(key)
    for (const listener of listenersByKey.get(key) ?? []) {
        listener()
    }
}

export function useLocalStorage<T>(
    key: string,
    initialValue: T
): [T, (next: T | ((prev: T) => T)) => void] {
    const value = useSyncExternalStore(
        useCallback(
            (onStoreChange: () => void) => subscribeKey(key, onStoreChange),
            [key]
        ),
        () => readStored(key, initialValue),
        () => initialValue
    )

    const update = useCallback(
        (next: T | ((prev: T) => T)) => {
            const resolved =
                typeof next === "function"
                    ? (next as (prev: T) => T)(readStored(key, initialValue))
                    : next
            try {
                window.localStorage.setItem(key, JSON.stringify(resolved))
            } catch {
                // Storage failures are non-fatal for view state.
            }
            notifyKey(key)
        },
        [key, initialValue]
    )

    return [value, update]
}

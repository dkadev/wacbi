"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"

const themes = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "System" },
] as const

const emptySubscribe = () => () => {}

export default function AppearanceSection() {
    const { theme, setTheme } = useTheme()
    const mounted = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    )

    return (
        <Card>
            <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>
                    Choose light, dark, or follow your system preference.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div
                    className="inline-flex overflow-hidden rounded-md border"
                    role="group"
                    aria-label="Theme"
                >
                    {themes.map(({ value, label }) => (
                        <Button
                            key={value}
                            type="button"
                            variant={
                                mounted && theme === value
                                    ? "default"
                                    : "ghost"
                            }
                            className="rounded-none"
                            onClick={() => setTheme(value)}
                        >
                            {label}
                        </Button>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
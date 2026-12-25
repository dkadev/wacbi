const mediaBaseURL =
    process.env.NEXT_PUBLIC_MEDIA_URL || "http://localhost:8080/api/media/"

export type MediaType = "image" | "sticker" | "video" | "audio"

const EXTENSION_TYPES: Record<string, MediaType> = {
    jpg: "image",
    jpeg: "image",
    png: "image",
    gif: "image",
    webp: "sticker",
    mp4: "video",
    opus: "audio",
    ogg: "audio",
    mp3: "audio",
}

export function isMediaUrl(content: string): boolean {
    return content.trim().startsWith(mediaBaseURL)
}

export function detectMediaType(content: string): MediaType | null {
    if (!isMediaUrl(content)) return null
    const pathname = content.trim().split(/[?#]/)[0]
    const extension = pathname.split(".").pop()?.toLowerCase() ?? ""
    return EXTENSION_TYPES[extension] ?? null
}

export { mediaBaseURL }

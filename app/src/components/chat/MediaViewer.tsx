"use client"

import * as React from "react"
import Image from "next/image"
import { ZoomIn, ZoomOut } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"

interface MediaViewerProps {
    src: string
    type: "image" | "video"
    open: boolean
    onOpenChange: (open: boolean) => void
}

const MIN_SCALE = 1
const MAX_SCALE = 4
const SCALE_STEP = 0.5

export function MediaViewer({
    src,
    type,
    open,
    onOpenChange,
}: MediaViewerProps) {
    const [scale, setScale] = React.useState(MIN_SCALE)

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) setScale(MIN_SCALE)
                onOpenChange(nextOpen)
            }}
        >
            <DialogContent className="max-w-[95vw] gap-2 overflow-hidden border-none bg-black/90 p-2 text-white sm:rounded-lg">
                <DialogTitle className="sr-only">Media viewer</DialogTitle>
                {type === "image" && (
                    <div className="flex items-center justify-center gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-white/10 hover:text-white"
                            disabled={scale <= MIN_SCALE}
                            onClick={() =>
                                setScale((s) => Math.max(MIN_SCALE, s - SCALE_STEP))
                            }
                        >
                            <ZoomOut className="h-4 w-4" />
                            <span className="sr-only">Zoom out</span>
                        </Button>
                        <span className="w-12 text-center text-xs">
                            {Math.round(scale * 100)}%
                        </span>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-white hover:bg-white/10 hover:text-white"
                            disabled={scale >= MAX_SCALE}
                            onClick={() =>
                                setScale((s) => Math.min(MAX_SCALE, s + SCALE_STEP))
                            }
                        >
                            <ZoomIn className="h-4 w-4" />
                            <span className="sr-only">Zoom in</span>
                        </Button>
                    </div>
                )}
                <div className="max-h-[85vh] overflow-auto rounded-md">
                    {type === "image" ? (
                        <Image
                            src={src}
                            alt="Media"
                            width={0}
                            height={0}
                            sizes="95vw"
                            style={
                                scale === MIN_SCALE
                                    ? {
                                          width: "auto",
                                          height: "auto",
                                          maxWidth: "100%",
                                          maxHeight: "85vh",
                                      }
                                    : {
                                          width: `${scale * 100}%`,
                                          height: "auto",
                                      }
                            }
                            className="mx-auto block"
                            unoptimized
                        />
                    ) : (
                        <video
                            src={src}
                            controls
                            autoPlay
                            className="mx-auto block max-h-[85vh] w-auto"
                        />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

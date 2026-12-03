import Image from "next/image"
import { cn } from "@/lib/utils"

export function Logo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="Gems Loot Tracker"
      width={373}
      height={188}
      priority={priority}
      className={cn("h-12 w-auto select-none", className)}
    />
  )
}

import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        // Minimalis, palet tailwind, user friendly
        "flex h-10 w-full min-w-0 rounded-lg border-2 border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-4 py-2 text-base text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 shadow-sm outline-none transition-colors",
        "focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "file:text-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        "aria-invalid:ring-red-400/20 dark:aria-invalid:ring-red-600/40 aria-invalid:border-red-400 dark:aria-invalid:border-red-600",
        className
      )}
      {...props}
    />
  )
}

export { Input }

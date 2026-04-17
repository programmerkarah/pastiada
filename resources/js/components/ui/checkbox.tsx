import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        // Tailwind color palette for dark/light mode
        "peer size-4 shrink-0 rounded-[4px] border-2 border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-blue-200 dark:focus-visible:ring-blue-800 focus-visible:border-blue-500",
        "data-[state=checked]:bg-emerald-800 data-[state=checked]:border-emerald-800 data-[state=checked]:text-white",
        "aria-invalid:ring-red-400/20 aria-invalid:border-red-400",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100",
        "dark:data-[state=checked]:bg-emerald-700 dark:data-[state=checked]:border-emerald-700 dark:data-[state=checked]:text-white",
        "dark:aria-invalid:ring-red-600/40 dark:aria-invalid:border-red-600",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current transition-none"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }

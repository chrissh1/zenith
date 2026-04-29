import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-sage-200 bg-linen px-4 text-sm outline-none transition placeholder:text-sage-400 focus:border-sage-400 focus:ring-2 focus:ring-sage-100",
        className
      )}
      {...props}
    />
  )
);

Input.displayName = "Input";

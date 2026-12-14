import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export const buttonVariants = cva(
  "group/btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&>svg:last-child:not(:first-child)]:transition-transform [&>svg:last-child:not(:first-child)]:duration-200 hover:[&>svg:last-child:not(:first-child)]:translate-x-0.5",
  {
    variants: {
      variant: {
        primary:
          "btn-shine bg-slate-900 text-white hover:bg-slate-800 shadow-xs hover:shadow-md hover:shadow-slate-900/20",
        accent:
          "btn-shine bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs ring-1 ring-emerald-700/20 hover:shadow-lg hover:shadow-emerald-600/30 hover:-translate-y-px",
        outline:
          "border border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40 hover:text-emerald-900 shadow-2xs",
        outlineDark:
          "border border-white/30 bg-slate-800/95 text-white hover:border-amber-400/70 hover:bg-slate-700 shadow-sm hover:-translate-y-px",
        ghost: "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
        danger:
          "btn-shine bg-red-600 text-white hover:bg-red-700 shadow-xs hover:shadow-md hover:shadow-red-600/25",
        warning:
          "btn-shine bg-amber-600 text-white hover:bg-amber-700 shadow-xs hover:shadow-md hover:shadow-amber-600/25",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 py-2",
        lg: "h-11 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

import { cn } from "@/lib/cn";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  children: React.ReactNode;
};

export function PrimaryButton({ children, className, ...rest }: Props) {
  return (
    <button
      {...rest}
      className={cn(
        "inline-flex items-center justify-center rounded-[10px] bg-ink text-paper px-5 py-2.5 text-[13px] font-medium hover:opacity-85 transition-opacity disabled:opacity-60",
        className,
      )}
    >
      {children}
    </button>
  );
}

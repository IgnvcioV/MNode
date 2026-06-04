import { cn } from "@/lib/utils";

interface TableProps {
  children: React.ReactNode;
  className?: string;
  colSpan?: number;
  onClick?: () => void;
}

export function Table({ children, className }: TableProps) {
  return (
    <div className="relative w-full overflow-auto">
      <table className={cn("w-full caption-bottom text-sm", className)}>{children}</table>
    </div>
  );
}

export function TableHeader({ children, className }: TableProps) {
  return <thead className={cn("[&_tr]:border-b", className)}>{children}</thead>;
}

export function TableBody({ children, className }: TableProps) {
  return <tbody className={cn("[&_tr:last-child]:border-0", className)}>{children}</tbody>;
}

export function TableRow({ children, className, onClick }: TableProps) {
  return (
    <tr className={cn("border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", className)} onClick={onClick}>
      {children}
    </tr>
  );
}

export function TableHead({ children, className }: TableProps) {
  return (
    <th className={cn("h-12 px-4 text-left align-middle font-medium text-muted-foreground", className)}>
      {children}
    </th>
  );
}

export function TableCell({ children, className, colSpan }: TableProps) {
  return <td className={cn("p-4 align-middle", className)} colSpan={colSpan}>{children}</td>;
}

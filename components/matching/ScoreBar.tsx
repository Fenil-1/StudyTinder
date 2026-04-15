import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils/cn";

interface ScoreBarProps {
  label: string;
  value: number;
  max: number;
  className?: string;
}

export default function ScoreBar({ label, value, max, className }: ScoreBarProps) {
  const pct = Math.round((value / max) * 100);

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">
          {value}/{max}
        </span>
      </div>
      <Progress value={pct} className="h-1.5" />
    </div>
  );
}

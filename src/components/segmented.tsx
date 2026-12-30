import { Tabs } from "@/components/ui/tabs";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <Tabs
      aria-label="视图切换"
      size="sm"
      value={value}
      onValueChange={onChange}
      options={options}
      className={className}
    />
  );
}

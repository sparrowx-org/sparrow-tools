import type { MotionOptions, MotionController } from "./motion-runtime";
export type FluidTooltipItem = { id: string; label: string };
export type FluidTooltipOptions = MotionOptions & {
  active?: string;
  items?: FluidTooltipItem[];
  onSelect?: (id: string) => void;
};
export function mountFluidTooltip(target: HTMLElement, options?: FluidTooltipOptions): Omit<MotionController, "update"> & { update(options: FluidTooltipOptions): void };

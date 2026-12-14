"use client";

import StatusDropdown, {
  type StatusOption,
  type StatusTriggerStyle,
} from "@/components/ui/StatusDropdown";
import type { VehicleStatus } from "@/types/api";

interface VehicleStatusSelectProps {
  value: VehicleStatus;
  loading?: boolean;
  onChange: (status: VehicleStatus) => void;
}

const SELECTABLE_OPTIONS: Array<StatusOption<VehicleStatus>> = [
  {
    value: "available",
    label: "ទំនេរ",
    hint: "រួចរាល់សម្រាប់ជើងដំណើរ",
    dotClass: "bg-emerald-500",
  },
  {
    value: "maintenance",
    label: "កំពុងជួសជុល",
    hint: "ត្រូវការថែទាំបច្ចេកទេស",
    dotClass: "bg-amber-500",
  },
  {
    value: "retired",
    label: "ឈប់ប្រើ",
    hint: "បិទដំណើរការជាបណ្ដោះអាសន្ន",
    dotClass: "bg-red-500",
  },
];

const TRIGGER_META: Record<VehicleStatus, StatusTriggerStyle> = {
  available: {
    label: "ទំនេរ",
    dotClass: "bg-emerald-500",
    pillClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300",
  },
  on_trip: {
    label: "កំពុងធ្វើដំណើរ",
    dotClass: "bg-blue-500",
    pillClass:
      "border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-300",
  },
  maintenance: {
    label: "ជួសជុល",
    dotClass: "bg-amber-500",
    pillClass:
      "border-amber-300 bg-amber-50 text-amber-700 hover:border-amber-400",
  },
  retired: {
    label: "ឈប់ប្រើ",
    dotClass: "bg-red-500",
    pillClass:
      "border-red-200 bg-red-50 text-red-600 hover:border-red-300",
  },
};

export default function VehicleStatusSelect({
  value,
  loading = false,
  onChange,
}: VehicleStatusSelectProps) {
  return (
    <StatusDropdown<VehicleStatus>
      value={value}
      options={SELECTABLE_OPTIONS}
      triggerMeta={TRIGGER_META}
      ariaLabel="ជ្រើសរើសស្ថានភាពយានជំនិះ"
      loading={loading}
      onChange={onChange}
    />
  );
}

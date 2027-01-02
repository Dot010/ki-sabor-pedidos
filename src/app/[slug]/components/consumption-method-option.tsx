import { ConsumptionMethod } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";

interface ConsumptionMethodOptionProps {
  slug: string;
  option: ConsumptionMethod;
  label: string;
  hint: string;
  imageUrl: string;
}

const ConsumptionMethodOption = ({
  slug,
  option,
  label,
  hint,
  imageUrl,
}: ConsumptionMethodOptionProps) => {
  return (
    <Link
      href={`/${slug}/menu?consumptionMethod=${option}`}
      className="group flex flex-col items-center gap-3 rounded-2xl bg-card p-4 text-center shadow-[0_5px_0_hsl(var(--border))] ring-2 ring-border transition focus-visible:outline-none focus-visible:ring-ring active:translate-y-1 active:shadow-none sm:p-6"
    >
      <Image
        src={imageUrl}
        alt=""
        width={128}
        height={128}
        className="h-20 w-20 transition group-hover:scale-105 sm:h-28 sm:w-28"
      />
      <span className="space-y-1">
        <span className="block font-display text-xl sm:text-2xl">{label}</span>
        <span className="block text-xs text-muted-foreground sm:text-sm">
          {hint}
        </span>
      </span>
    </Link>
  );
};

export default ConsumptionMethodOption;

import { ConsumptionMethod } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface ConsumptionMethodOptionProps {
  slug: string;
  option: ConsumptionMethod;
  label: string;
  hint: string;
  imageUrl: string;
  // The main way of ordering: full width, picture beside the text.
  featured?: boolean;
}

const ConsumptionMethodOption = ({
  slug,
  option,
  label,
  hint,
  imageUrl,
  featured = false,
}: ConsumptionMethodOptionProps) => {
  return (
    <Link
      href={`/${slug}/menu?consumptionMethod=${option}`}
      className={cn(
        "group flex flex-col items-center gap-3 rounded-2xl bg-card p-4 text-center shadow-[0_5px_0_hsl(var(--border))] ring-2 ring-border transition focus-visible:outline-none focus-visible:ring-ring active:translate-y-1 active:shadow-none sm:p-6",
        featured &&
          "col-span-full flex-row gap-4 text-left ring-primary sm:gap-6",
      )}
    >
      <Image
        src={imageUrl}
        alt=""
        width={128}
        height={128}
        className={cn(
          "h-20 w-20 shrink-0 transition group-hover:scale-105 sm:h-28 sm:w-28",
          featured && "h-24 w-24",
        )}
      />
      <span className="space-y-1">
        <span
          className={cn(
            "block font-display text-xl sm:text-2xl",
            featured && "text-3xl text-primary sm:text-4xl",
          )}
        >
          {label}
        </span>
        <span className="block text-xs text-muted-foreground sm:text-sm">
          {hint}
        </span>
      </span>
    </Link>
  );
};

export default ConsumptionMethodOption;

import { ConsumptionMethod, Restaurant } from "@prisma/client";
import { ChevronLeftIcon, ScrollTextIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface RestaurantHeaderProps {
  restaurant: Pick<
    Restaurant,
    "name" | "slug" | "description" | "avatarImageUrl" | "coverImageUrl"
  >;
  consumptionMethod: ConsumptionMethod;
  status: { label: string; tone: "open" | "closed" | "warning" };
}

const statusClassName = {
  open: "text-[#7EE2AE]",
  closed: "text-[#D6B3CB]",
  warning: "text-highlight",
};

const consumptionMethodLabel: Record<ConsumptionMethod, string> = {
  DINE_IN: "Comer aqui",
  TAKEAWAY: "Para levar",
};

const RestaurantHeader = ({
  restaurant,
  consumptionMethod,
  status,
}: RestaurantHeaderProps) => {
  return (
    <header className="bg-[#2B0A26] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pb-5 pt-4 lg:px-6">
        <div className="flex items-center gap-3">
          <Link
            href={`/${restaurant.slug}`}
            aria-label="Voltar ao início"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/40"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </Link>
          <Image
            src={restaurant.avatarImageUrl}
            alt=""
            width={40}
            height={40}
            className="rounded-xl"
          />
          <div className="min-w-0 leading-none">
            <h1 className="font-display text-2xl text-primary">
              {restaurant.name.replace("Mundo ", "")}
            </h1>
            <p className={`mt-1 text-sm ${statusClassName[status.tone]}`}>
              {status.label}
            </p>
          </div>
          <Link
            href={`/${restaurant.slug}/orders`}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border border-white/40 px-3 py-2 text-sm font-semibold"
          >
            <ScrollTextIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Meus pedidos</span>
            <span className="sr-only sm:hidden">Meus pedidos</span>
          </Link>
        </div>
        <Link
          href={`/${restaurant.slug}`}
          className="self-start rounded-lg bg-white/10 px-3 py-1.5 text-sm"
        >
          {consumptionMethodLabel[consumptionMethod]}
          <span className="ml-2 font-semibold text-highlight">trocar</span>
        </Link>
      </div>
    </header>
  );
};

export default RestaurantHeader;

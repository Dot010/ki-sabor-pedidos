import { ChefHatIcon, MonitorIcon, ScrollTextIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getRestaurantBySlug } from "@/data/get-restaurant-by-slug";
import { getOpenStatus } from "@/helpers/restaurant-time";
import { isDemoMode } from "@/lib/demo";
import { db } from "@/lib/prisma";

import ConsumptionMethodOption from "./components/consumption-method-option";
import HeroCup from "./components/hero-cup";
import Intro from "./components/intro";

interface RestaurantPageProps {
  params: Promise<{ slug: string }>;
}

const RestaurantPage = async ({ params }: RestaurantPageProps) => {
  const { slug } = await params;
  const restaurant = await getRestaurantBySlug(slug);
  if (!restaurant) {
    return notFound();
  }
  const [hours, cheapest] = await Promise.all([
    db.openingHours.findMany({ where: { restaurantId: restaurant.id } }),
    db.product.findFirst({
      where: { restaurantId: restaurant.id, isAvailable: true },
      orderBy: { price: "asc" },
      select: { price: true },
    }),
  ]);
  const status = restaurant.isPaused
    ? { isOpen: false, label: "Pedidos pausados por alguns minutos" }
    : getOpenStatus(hours);

  return (
    <main className="min-h-dvh">
      <Intro />

      {/* Topo roxo-açaí com o copo 3D girando */}
      <section className="relative overflow-hidden bg-[#2B0A26] text-white">
        <div className="mx-auto max-w-xl px-5 pt-4 lg:max-w-5xl">
          <div className="flex items-center gap-3">
            <Image
              src={restaurant.avatarImageUrl}
              alt=""
              width={40}
              height={40}
              className="rounded-xl"
              priority
            />
            <p className="leading-none">
              <span className="block text-sm text-[#D6B3CB]">mundo</span>
              <span className="font-display text-2xl text-primary">
                Ki <span className="text-white">Sabor</span>
              </span>
            </p>
            <Link
              href={`/${slug}/orders`}
              className="ml-auto inline-flex items-center gap-2 rounded-xl border border-white/40 px-3 py-2 text-sm font-semibold"
            >
              <ScrollTextIcon className="h-4 w-4" />
              Meus pedidos
            </Link>
          </div>

          <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-10">
            <div className="pt-6 lg:pt-10">
              <h1 className="max-w-[9ch] font-display text-[clamp(44px,13vw,72px)] leading-[0.92]">
                Teu açaí, do teu jeito.
              </h1>
              <p className="mt-3 max-w-[30ch] text-lg text-[#E7C9DC]">
                {restaurant.description}
              </p>
            </div>
            <div className="relative -mx-5 h-[300px] lg:mx-0 lg:h-[380px]">
              <HeroCup />
              {cheapest && (
                <p className="absolute right-6 top-6 z-10 grid h-24 w-24 rotate-[10deg] place-content-center rounded-full bg-highlight text-center text-highlight-foreground shadow-[0_4px_0_rgba(0,0,0,.18)]">
                  <span className="text-xs font-semibold leading-none">
                    desde
                  </span>
                  <span className="font-display text-2xl leading-none">
                    R${Math.floor(cheapest.price / 100)}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="h-10 rounded-t-[50%] bg-background" aria-hidden />
      </section>

      <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 pb-12">
        <div>
          <h2 className="font-display text-3xl text-primary">
            Como tu queres o teu pedido?
          </h2>
          <p className="mt-1 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
            <span className={status.isOpen ? "font-semibold text-success" : ""}>
              {status.label}
            </span>
            <span>Sant&apos;Ana do Livramento</span>
          </p>
        </div>

        {/* Delivery comes first and big; the others only if the shop offers them. */}
        <div className="grid grid-cols-2 gap-3">
          {restaurant.offersDelivery && (
            <ConsumptionMethodOption
              slug={slug}
              option="DELIVERY"
              label="Delivery"
              hint="Recebe em casa, em Livramento ou em Rivera"
              imageUrl="/kisabor/delivery.svg"
              featured
            />
          )}
          {restaurant.offersTakeaway && (
            <ConsumptionMethodOption
              slug={slug}
              option="TAKEAWAY"
              label="Retirar na loja"
              hint="Copo com tampa, pega no balcão"
              imageUrl="/kisabor/take-away.svg"
            />
          )}
          {restaurant.offersDineIn && (
            <ConsumptionMethodOption
              slug={slug}
              option="DINE_IN"
              label="Comer aqui"
              hint="Pega no balcão e come na loja"
              imageUrl="/kisabor/dine-in.svg"
            />
          )}
        </div>

        {isDemoMode() && (
          <aside className="rounded-2xl border-l-4 border-ring bg-card p-5 text-sm">
            <p className="font-semibold">Este é um projeto de demonstração</p>
            <p className="mt-1 text-muted-foreground">
              Faz um pedido como cliente (o pagamento é de teste) e acompanha do
              outro lado do balcão.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/${slug}/admin/login`}
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 font-semibold text-background"
              >
                <ChefHatIcon className="h-4 w-4" />
                Painel da loja
              </Link>
              <Link
                href={`/${slug}/telao`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-semibold ring-2 ring-border"
              >
                <MonitorIcon className="h-4 w-4" />
                TV de senhas
              </Link>
            </div>
          </aside>
        )}
      </div>
    </main>
  );
};

export default RestaurantPage;

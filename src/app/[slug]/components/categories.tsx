"use client";

import { ConsumptionMethod, Prisma } from "@prisma/client";
import { useSearchParams } from "next/navigation";
import { useContext, useEffect, useState } from "react";

import { formatCurrency } from "@/helpers/format-currency";
import { cn } from "@/lib/utils";

import CartPanel from "../menu/components/cart-panel";
import CartSheet from "../menu/components/cart-sheet";
import { CartContext } from "../menu/contexts/cart";
import Products from "./products";

interface RestaurantCategoriesProps {
  restaurant: Prisma.RestaurantGetPayload<{
    include: {
      menuCategories: {
        include: {
          products: {
            include: { optionGroups: { include: { options: true } } };
          };
        };
      };
    };
  }>;
  consumptionMethod: ConsumptionMethod;
  orderingBlockedMessage: string | null;
}

const sectionId = (categoryId: string) => `categoria-${categoryId}`;

const RestaurantCategories = ({
  restaurant,
  consumptionMethod,
  orderingBlockedMessage,
}: RestaurantCategoriesProps) => {
  const categories = restaurant.menuCategories;
  // Coming back from a product page scrolls to the category it came from.
  const searchParams = useSearchParams();
  const [current, setCurrent] = useState(
    searchParams.get("category") ?? categories[0]?.id,
  );

  useEffect(() => {
    const from = searchParams.get("category");
    if (from && from !== categories[0]?.id) {
      document.getElementById(sectionId(from))?.scrollIntoView();
    }
    // The tab of the section on screen is highlighted while scrolling.
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setCurrent(entry.target.id.replace("categoria-", ""));
          }
        }),
      { rootMargin: "-35% 0px -60% 0px" },
    );
    categories.forEach((category) => {
      const section = document.getElementById(sectionId(category.id));
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on load
  }, []);

  const goTo = (categoryId: string) => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    document
      .getElementById(sectionId(categoryId))
      ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };

  const { items, total, totalQuantity, toggleCart } = useContext(CartContext);

  return (
    <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10 lg:px-6">
      <div>
        {/* Cardápio: abas como a régua de um quadro de parede */}
        <nav
          aria-label="Categorias"
          className="sticky top-0 z-20 flex gap-6 overflow-x-auto border-b-2 border-border bg-background px-5 [scrollbar-width:none] lg:px-0"
        >
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              aria-current={category.id === current ? "true" : undefined}
              onClick={() => goTo(category.id)}
              className={cn(
                "-mb-0.5 shrink-0 border-b-[3px] border-transparent pb-2.5 pt-3.5 font-semibold text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                category.id === current && "border-primary text-foreground",
              )}
            >
              {category.name}
            </button>
          ))}
        </nav>

        <div className="px-5 pb-32 lg:px-0 lg:pb-12">
          {categories.map((category) => (
            <section
              key={category.id}
              id={sectionId(category.id)}
              aria-labelledby={`${sectionId(category.id)}-t`}
              className="scroll-mt-14 pt-8"
            >
              <h2
                id={`${sectionId(category.id)}-t`}
                className="mb-2 font-display text-4xl leading-none text-primary"
              >
                {category.name}
              </h2>
              <Products
                slug={restaurant.slug}
                consumptionMethod={consumptionMethod}
                categoryId={category.id}
                products={category.products}
              />
            </section>
          ))}
        </div>
      </div>

      {/* Desktop: a sacola fica ao lado do cardápio */}
      <aside className="hidden rounded-2xl bg-card p-5 ring-2 ring-border lg:sticky lg:top-16 lg:mt-8 lg:block">
        <CartPanel blockedMessage={orderingBlockedMessage} />
      </aside>

      {/* Celular: o canhoto do pedido, que abre a sacola */}
      {items.length > 0 && (
        <button
          type="button"
          onClick={toggleCart}
          className="ticket-stub fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-xl grid-cols-[auto_1fr_auto] items-center gap-3.5 rounded-lg bg-primary px-4 py-3 text-left text-primary-foreground shadow-lg lg:hidden"
        >
          <span className="border-r-2 border-dashed border-white/55 pr-3.5 font-display text-3xl leading-none">
            {totalQuantity}
          </span>
          <span className="font-semibold leading-tight">
            Teu pedido
            <small className="block text-sm font-normal opacity-85">
              {formatCurrency(total)}
            </small>
          </span>
          <span className="rounded-md bg-white px-3.5 py-2 font-extrabold text-[#B80F61]">
            Ver pedido
          </span>
        </button>
      )}
      <CartSheet blockedMessage={orderingBlockedMessage} />
    </div>
  );
};

export default RestaurantCategories;

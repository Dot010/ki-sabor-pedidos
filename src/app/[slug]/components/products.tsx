import { ConsumptionMethod, Prisma } from "@prisma/client";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type BoardProduct = Prisma.ProductGetPayload<{
  include: { optionGroups: { include: { options: true } } };
}>;

interface ProductsProps {
  slug: string;
  consumptionMethod: ConsumptionMethod;
  categoryId: string;
  products: BoardProduct[];
}

const reais = (cents: number) =>
  Number.isInteger(cents / 100)
    ? String(cents / 100)
    : (cents / 100).toFixed(2).replace(".", ",");

// The category already says "Milkshakes", so "Milkshake Oreo" reads "Oreo".
// Names that would start in lower case ("do teu jeito") stay whole.
const shortName = (name: string) => {
  const short = name.replace(/^(Açaí|Milkshake|Sorvete) /, "");
  return /^\p{Ll}/u.test(short) ? name : short;
};

const sizesOf = (product: BoardProduct) =>
  product.optionGroups.find((group) => group.name === "Tamanho")?.options ?? [];

// The menu as a wall board, like the shop's printed posters: name, a dotted
// line and the price of each size in columns. Tapping a row opens the product.
const Products = ({
  slug,
  consumptionMethod,
  categoryId,
  products,
}: ProductsProps) => {
  const query = new URLSearchParams({
    consumptionMethod,
    category: categoryId,
  });
  // Column headers come from the first product with sizes ("300 ml", ...).
  const columns = sizesOf(
    products.find((p) => sizesOf(p).length) ?? products[0],
  ).map((option) => option.name);
  const headers = columns.length ? columns : ["Preço"];
  // When every product has the same description, it is shown once above.
  const sameDescription = products.every(
    (p) => p.description === products[0]?.description,
  );

  return (
    <div style={{ "--n": headers.length } as React.CSSProperties}>
      {products.length > 1 && sameDescription && (
        <p className="mb-3 text-muted-foreground">{products[0].description}</p>
      )}
      <div
        aria-hidden
        className="grid grid-cols-[1fr_repeat(var(--n),62px)_28px] gap-1 border-b-2 border-foreground pb-1.5 text-right text-xs font-semibold text-muted-foreground"
      >
        <span />
        {headers.map((header) => (
          <span key={header}>{header}</span>
        ))}
        <span />
      </div>
      <ul>
        {products.map((product) => {
          const sizes = sizesOf(product);
          const prices = sizes.length
            ? sizes.map((size) => ({
                value: product.price + size.price,
                // e.g. the Gourmet's middle cup is 550 ml, not 500 ml.
                note:
                  columns.length && !columns.includes(size.name)
                    ? size.name
                    : null,
              }))
            : [{ value: product.price, note: null }];
          const row = (
            <>
              <span className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap text-[17px] font-extrabold after:h-0 after:flex-1 after:-translate-y-1 after:border-b-2 after:border-dotted after:border-[#D9AFC4]">
                {shortName(product.name)}
              </span>
              {headers.map((_, i) => {
                const price = prices[i];
                return (
                  <span
                    key={i}
                    className="relative whitespace-nowrap text-right font-display text-lg"
                  >
                    {price && (
                      <>
                        <small className="mr-0.5 font-sans text-[11px] font-extrabold text-muted-foreground">
                          R$
                        </small>
                        {reais(price.value)}
                        {price.note && (
                          // Out of the flow, so the row keeps its height and the "+" stays aligned.
                          <small className="absolute right-0 top-full font-sans text-[10px] leading-none text-muted-foreground">
                            {price.note}
                          </small>
                        )}
                      </>
                    )}
                  </span>
                );
              })}
              <span
                aria-hidden
                className={cn(
                  "grid h-7 w-7 place-items-center self-center rounded-full text-lg font-extrabold leading-none",
                  product.isAvailable && "bg-primary text-primary-foreground",
                )}
              >
                {product.isAvailable ? "+" : ""}
              </span>
              {(!sameDescription ||
                products.length === 1 ||
                !product.isAvailable) && (
                <span
                  className={cn(
                    "col-span-full -mt-0.5 text-sm",
                    product.isAvailable
                      ? "text-muted-foreground"
                      : "font-semibold text-destructive",
                  )}
                >
                  {product.isAvailable ? product.description : "Esgotado hoje"}
                </span>
              )}
            </>
          );
          const className =
            "grid w-full grid-cols-[1fr_repeat(var(--n),62px)_28px] items-baseline gap-1 py-3";
          return (
            <li key={product.id} className="border-b border-border">
              {product.isAvailable ? (
                <Link
                  href={`/${slug}/menu/${product.id}?${query}`}
                  aria-label={`${product.name}, ${prices.map((p) => "R$ " + reais(p.value)).join(" / ")}`}
                  className={cn(
                    className,
                    "rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary",
                  )}
                >
                  {row}
                </Link>
              ) : (
                <div aria-disabled className={cn(className, "opacity-50")}>
                  {row}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default Products;

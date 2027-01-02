"use client";

import { OrderStatus, Prisma } from "@prisma/client";
import { MapPinIcon, MessageCircleIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CONSUMPTION_METHOD_LABELS } from "@/helpers/delivery";
import { formatCurrency } from "@/helpers/format-currency";
import { formatPesos } from "@/helpers/payment";
import { formatPhone, whatsappUrl } from "@/lib/phone";
import { cn } from "@/lib/utils";

import { advanceOrder } from "../actions/orders";

export type BoardOrder = Prisma.OrderGetPayload<{
  include: {
    orderProducts: {
      include: {
        product: { select: { name: true } };
        options: { select: { id: true; name: true } };
      };
    };
  };
}>;

const columns: Array<{
  status: OrderStatus;
  title: string;
  dot: string;
  action: string;
  actionClassName: string;
}> = [
  {
    status: "PAYMENT_CONFIRMED",
    title: "Novos pedidos",
    dot: "bg-sky-500",
    action: "Iniciar preparo",
    actionClassName:
      "bg-highlight text-highlight-foreground hover:bg-highlight/90",
  },
  {
    status: "IN_PREPARATION",
    title: "Em preparo",
    dot: "bg-amber-500",
    action: "Marcar como pronto",
    actionClassName: "",
  },
  {
    status: "READY",
    title: "Prontos",
    dot: "bg-emerald-500",
    action: "Entregue",
    actionClassName: "bg-secondary text-secondary-foreground hover:bg-accent",
  },
  {
    status: "OUT_FOR_DELIVERY",
    title: "Saiu pra entrega",
    dot: "bg-primary",
    action: "Entregue",
    actionClassName: "bg-secondary text-secondary-foreground hover:bg-accent",
  },
];

// Opens the address in Google Maps (works for both sides of the border).
const mapUrl = (order: BoardOrder) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [
      order.deliveryAddress,
      order.deliveryZone,
      order.deliveryCity,
      order.deliveryCity === "Rivera" ? "Uruguay" : "Brasil",
    ]
      .filter(Boolean)
      .join(", "),
  )}`;

// A ready-made WhatsApp message for the customer, depending on the step.
const whatsappMessage = (order: BoardOrder) => {
  const firstName = order.customerName.split(" ")[0];
  const hello = `Oi, ${firstName}! Aqui é da Ki Sabor.`;
  if (order.status === "OUT_FOR_DELIVERY") {
    return `${hello} Teu pedido #${order.id} saiu pra entrega e já está a caminho.`;
  }
  if (order.status === "READY" && order.consumptionMethod !== "DELIVERY") {
    return `${hello} Teu pedido #${order.id} está pronto, pode retirar no balcão.`;
  }
  return `${hello} É sobre o teu pedido #${order.id}.`;
};

// What the courier has to do about money, in one line.
const paymentInstruction = (
  order: Pick<
    BoardOrder,
    "paymentMethod" | "total" | "cashCurrency" | "totalInPesos" | "changeFor"
  >,
) => {
  if (order.paymentMethod === "ONLINE") return "Pago online, não cobrar";
  if (order.paymentMethod === "CARD_ON_DELIVERY") {
    return `Levar maquininha: ${formatCurrency(order.total)}`;
  }
  const inPesos = order.cashCurrency === "UYU" && order.totalInPesos;
  const due = inPesos || order.total;
  const money = inPesos ? formatPesos : formatCurrency;
  if (!order.changeFor) return `Cobrar em dinheiro: ${money(due)}`;
  return `Cobrar em dinheiro: ${money(due)} · troco pra ${money(order.changeFor)} (levar ${money(order.changeFor - due)})`;
};

const minutesAgo = (date: Date) => {
  const minutes = Math.max(
    0,
    Math.round((Date.now() - new Date(date).getTime()) / 60000),
  );
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  // Old orders read as "há 3 h" or "há 2 dias" instead of "há 5614 min".
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
};

const Ticket = ({
  slug,
  order,
  action,
  actionClassName,
}: {
  slug: string;
  order: BoardOrder;
  action: string;
  actionClassName: string;
}) => {
  const [isPending, startTransition] = useTransition();
  const handleAdvance = () =>
    startTransition(async () => {
      const result = await advanceOrder(slug, order.id);
      if (!result.ok) toast.error(result.error);
    });

  return (
    <article className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-xl font-extrabold">#{order.id}</span>
        {/* Relative time differs between server and browser by design. */}
        <span
          className="text-xs text-muted-foreground"
          suppressHydrationWarning
        >
          {minutesAgo(order.updatedAt)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        <span
          className={cn(
            order.consumptionMethod === "DELIVERY" && "font-bold text-primary",
          )}
        >
          {CONSUMPTION_METHOD_LABELS[order.consumptionMethod]}
        </span>{" "}
        · {order.customerName} · {formatPhone(order.customerPhone)}
      </p>
      {order.consumptionMethod === "DELIVERY" && (
        <address className="rounded-xl bg-secondary px-3 py-2 text-sm not-italic">
          <span className="font-semibold">{order.deliveryAddress}</span>
          {order.deliveryComplement && `, ${order.deliveryComplement}`}
          <span className="block text-xs text-muted-foreground">
            {order.deliveryZone} · {order.deliveryCity}
            {order.deliveryReference && ` · ${order.deliveryReference}`}
          </span>
        </address>
      )}
      {order.consumptionMethod === "DELIVERY" && (
        <p
          className={cn(
            "rounded-xl px-3 py-2 text-sm font-semibold",
            order.paymentMethod === "ONLINE"
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-900",
          )}
        >
          {paymentInstruction(order)}
        </p>
      )}
      <ul className="flex flex-col gap-2 text-sm">
        {order.orderProducts.map((item) => (
          <li key={item.id} className="flex gap-2">
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-secondary px-1.5 text-xs font-bold">
              {item.quantity}
            </span>
            <span className="min-w-0">
              <span className="font-medium">{item.product.name}</span>
              {item.options.length > 0 && (
                <span className="block text-xs text-muted-foreground">
                  {item.options.map((o) => o.name).join(", ")}
                </span>
              )}
              {item.notes && (
                <span className="mt-1 block rounded-lg bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">
                  Obs.: {item.notes}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        {order.consumptionMethod === "DELIVERY" && (
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <a href={mapUrl(order)} target="_blank" rel="noopener noreferrer">
              <MapPinIcon />
              Abrir no mapa
            </a>
          </Button>
        )}
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <a
            href={whatsappUrl(order.customerPhone, whatsappMessage(order))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircleIcon />
            WhatsApp
          </a>
        </Button>
      </div>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <span className="text-sm font-semibold">
          {formatCurrency(order.total)}
          {order.deliveryFee > 0 && (
            <span className="block text-xs font-normal text-muted-foreground">
              com entrega {formatCurrency(order.deliveryFee)}
            </span>
          )}
        </span>
        <Button
          size="sm"
          className={cn("rounded-full", actionClassName)}
          disabled={isPending}
          onClick={handleAdvance}
        >
          {isPending ? "Salvando…" : action}
        </Button>
      </div>
    </article>
  );
};

const OrderBoard = ({
  slug,
  orders,
  showDelivery,
}: {
  slug: string;
  orders: BoardOrder[];
  // Without delivery there's no "Saiu pra entrega" column.
  showDelivery: boolean;
}) => (
  <div
    className={cn(
      "grid items-start gap-4",
      showDelivery ? "md:grid-cols-2 xl:grid-cols-4" : "lg:grid-cols-3",
    )}
  >
    {columns
      .filter((column) => showDelivery || column.status !== "OUT_FOR_DELIVERY")
      .map((column) => {
        const columnOrders = orders.filter((o) => o.status === column.status);
        return (
          <section
            key={column.status}
            aria-label={column.title}
            className="flex flex-col gap-3 rounded-3xl bg-secondary p-3"
          >
            <header className="flex items-center justify-between px-2 pt-1">
              <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal">
                <span className={cn("h-2.5 w-2.5 rounded-full", column.dot)} />
                {column.title}
              </h2>
              <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold">
                {columnOrders.length}
              </span>
            </header>
            {columnOrders.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Nada por aqui.
              </p>
            ) : (
              columnOrders.map((order) => (
                <Ticket
                  key={order.id}
                  slug={slug}
                  order={order}
                  // A ready delivery order goes out; a pick-up one is handed over.
                  action={
                    order.status === "READY" &&
                    order.consumptionMethod === "DELIVERY"
                      ? "Saiu pra entrega"
                      : column.action
                  }
                  actionClassName={column.actionClassName}
                />
              ))
            )}
          </section>
        );
      })}
  </div>
);

export default OrderBoard;

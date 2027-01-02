"use client";

import { Prisma } from "@prisma/client";
import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { CONSUMPTION_METHOD_LABELS } from "@/helpers/delivery";
import { formatCurrency } from "@/helpers/format-currency";
import {
  deliverySteps,
  orderStatusDisplay,
  orderSteps,
  toneClassName,
} from "@/helpers/order-status";
import {
  formatPesos,
  PAYMENT_METHOD_LABELS,
  statusLabelFor,
} from "@/helpers/payment";
import { RESTAURANT_TIME_ZONE } from "@/helpers/restaurant-time";
import { cn } from "@/lib/utils";

import { forgetCustomer } from "../actions/customer";
import { ORDER_PRIVATE_FIELDS } from "../private-fields";

interface OrderListProps {
  slug: string;
  orders: Array<
    Prisma.OrderGetPayload<{
      omit: typeof ORDER_PRIVATE_FIELDS;
      include: {
        orderProducts: {
          include: {
            product: { select: { name: true } };
            options: { select: { id: true; name: true } };
          };
        };
      };
    }>
  >;
}

// A fixed time zone keeps the server render and the browser render identical.
const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: RESTAURANT_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const OrderList = ({ slug, orders }: OrderListProps) => {
  const router = useRouter();
  const handleChangePhone = async () => {
    await forgetCustomer();
    router.refresh();
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            asChild
            variant="secondary"
            size="icon"
            className="rounded-full"
          >
            <Link href={`/${slug}`} aria-label="Voltar ao início">
              <ChevronLeftIcon />
            </Link>
          </Button>
          <h1 className="text-3xl font-extrabold">Meus pedidos</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={handleChangePhone}
        >
          Trocar número
        </Button>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-card p-8 text-center shadow-sm ring-1 ring-border">
          <p className="font-medium">
            Nenhum pedido encontrado para este número.
          </p>
          <Button asChild className="mt-4 rounded-full">
            <Link href={`/${slug}`}>Fazer um pedido</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const status = orderStatusDisplay[order.status];
            const isDelivery = order.consumptionMethod === "DELIVERY";
            // Delivery orders aren't picked up at the counter.
            const statusLabel =
              isDelivery && order.status === "READY"
                ? "Pronto, logo sai pra entrega"
                : statusLabelFor(
                    order.status,
                    order.paymentMethod,
                    status.label,
                  );
            const payOnDelivery = order.paymentMethod !== "ONLINE";
            // A ready delivery order is still in the shop: not on its way yet.
            const step =
              isDelivery && order.status === "READY" ? 2 : status.step;
            const steps = isDelivery ? deliverySteps : orderSteps;
            const isHighlighted =
              order.status === "READY" || order.status === "OUT_FOR_DELIVERY";
            return (
              <article
                key={order.id}
                className={cn(
                  "ticket-top flex flex-col gap-4 rounded-md bg-card px-5 pb-5 pt-6 shadow-[0_2px_0_hsl(var(--border))]",
                  isHighlighted && "outline outline-2 outline-success",
                )}
              >
                {/* Ficha de senha: o número grande é o que a TV chama */}
                <div className="text-center">
                  <p className="font-display text-lg text-primary">
                    mundo Ki Sabor
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {isDelivery ? "Teu pedido" : "Tua senha"}
                  </p>
                  <p className="font-display text-7xl leading-[0.9] text-foreground">
                    {String(order.id).padStart(3, "0")}
                  </p>
                  <span
                    className={cn(
                      "mt-3 inline-block rounded-md px-3 py-1 text-xs font-semibold",
                      toneClassName[status.tone],
                    )}
                  >
                    {statusLabel}
                  </span>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Pedido #{order.id} ·{" "}
                    {dateFormatter.format(new Date(order.createdAt))}
                  </p>
                </div>
                <hr className="border-t-2 border-dashed border-border" />

                {isHighlighted && (
                  <p className="font-display text-lg font-bold text-success">
                    {order.status === "OUT_FOR_DELIVERY"
                      ? "Teu pedido saiu pra entrega e está a caminho!"
                      : isDelivery
                        ? "Teu pedido está pronto e logo sai pra entrega!"
                        : "Teu pedido está pronto! Mostra a senha no balcão."}
                  </p>
                )}

                {order.status !== "PAYMENT_FAILED" && (
                  <ol
                    className="grid grid-cols-3 gap-2"
                    aria-label="Andamento do pedido"
                  >
                    {steps.map((stepLabel, index) => {
                      // Paid to the courier: the first step is "received".
                      const label =
                        index === 0 && payOnDelivery ? "Recebido" : stepLabel;
                      const done = index < step;
                      return (
                        <li
                          key={label}
                          className={cn(
                            "flex flex-col gap-1.5 text-xs",
                            done
                              ? "font-medium text-foreground"
                              : "text-muted-foreground",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 rounded-full",
                              done ? "bg-primary" : "bg-muted",
                            )}
                          />
                          {label}
                        </li>
                      );
                    })}
                  </ol>
                )}

                <ul className="flex flex-col gap-2 text-sm">
                  {order.orderProducts.map((orderProduct) => (
                    <li key={orderProduct.id} className="flex gap-2">
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-secondary px-1.5 text-xs font-semibold">
                        {orderProduct.quantity}
                      </span>
                      <span className="min-w-0">
                        {orderProduct.product.name}
                        {(orderProduct.options.length > 0 ||
                          orderProduct.notes) && (
                          <span className="block text-xs text-muted-foreground">
                            {[
                              orderProduct.options
                                .map((o) => o.name)
                                .join(", "),
                              orderProduct.notes && `"${orderProduct.notes}"`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                {payOnDelivery && (
                  <p className="rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900">
                    {PAYMENT_METHOD_LABELS[order.paymentMethod]}:{" "}
                    <strong>
                      {order.cashCurrency === "UYU" && order.totalInPesos
                        ? formatPesos(order.totalInPesos)
                        : formatCurrency(order.total)}
                    </strong>
                    {order.changeFor &&
                      ` · troco pra ${
                        order.cashCurrency === "UYU"
                          ? formatPesos(order.changeFor)
                          : formatCurrency(order.changeFor)
                      }`}
                  </p>
                )}
                {order.deliveryFee > 0 && (
                  <p className="flex justify-between text-sm text-muted-foreground">
                    <span>Taxa de entrega</span>
                    <span>{formatCurrency(order.deliveryFee)}</span>
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between border-t pt-3 text-sm">
                  <span className="text-muted-foreground">
                    {CONSUMPTION_METHOD_LABELS[order.consumptionMethod]}
                    {order.deliveryZone && ` · ${order.deliveryZone}`}
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};

export default OrderList;

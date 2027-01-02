import AutoRefresh from "@/components/auto-refresh";
import { getCustomerPhone } from "@/lib/customer-phone";
import { db } from "@/lib/prisma";

import CheckoutSuccess from "./components/checkout-success";
import OrderList from "./components/order-list";
import OrderStatusNotifier from "./components/order-status-notifier";
import PhoneForm from "./components/phone-form";
import { ORDER_PRIVATE_FIELDS } from "./private-fields";

interface OrdersPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ checkout?: string }>;
}

const OrdersPage = async ({ params, searchParams }: OrdersPageProps) => {
  const { slug } = await params;
  const { checkout } = await searchParams;
  const success = checkout === "success" && <CheckoutSuccess />;
  const phone = await getCustomerPhone();
  if (!phone) {
    return (
      <>
        {success}
        <PhoneForm slug={slug} />
      </>
    );
  }
  const orders = await db.order.findMany({
    orderBy: {
      createdAt: "desc",
    },
    where: {
      customerPhone: phone,
      restaurant: { slug },
    },
    // Anyone who types a number can open this page, so the address and the
    // phone itself never reach the browser: only items, status and bairro.
    omit: ORDER_PRIVATE_FIELDS,
    include: {
      orderProducts: {
        include: {
          product: { select: { name: true } },
          options: { select: { id: true, name: true } },
        },
      },
    },
  });
  // Keep checking while something is still on its way.
  const hasActiveOrder = orders.some((order) =>
    [
      "PENDING",
      "PAYMENT_CONFIRMED",
      "IN_PREPARATION",
      "READY",
      "OUT_FOR_DELIVERY",
    ].includes(order.status),
  );

  return (
    <>
      {success}
      <AutoRefresh seconds={5} enabled={hasActiveOrder} />
      <OrderStatusNotifier
        orders={orders.map(({ id, status, consumptionMethod }) => ({
          id,
          status,
          consumptionMethod,
        }))}
      />
      <OrderList slug={slug} orders={orders} />
    </>
  );
};

export default OrdersPage;

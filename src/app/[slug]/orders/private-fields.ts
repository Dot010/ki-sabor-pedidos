// Order fields that stay on the server in "Meus pedidos".
export const ORDER_PRIVATE_FIELDS = {
  customerPhone: true,
  deliveryAddress: true,
  deliveryComplement: true,
  deliveryReference: true,
} as const;

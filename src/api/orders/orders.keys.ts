export const orderKeys = {
  orders: (userId: string | null) => ['orders', userId] as const,
  order: (orderId: string) => ['order', orderId] as const,
};

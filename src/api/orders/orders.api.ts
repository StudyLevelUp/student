'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { OrderDto, OrderQuoteDto, OrderRequestDto } from './orders.dto';

/** Buy paid courses (/api/v1/student/orders): price, order, follow, cancel. */
export function createOrdersApi(api: ApiClient) {
  const order = (orderId: string | number) => ({
    params: { path: { orderId: toId(orderId) } },
  });
  return {
    /** Prices courses with running sales and an optional promo code. Saves nothing. */
    async quote(body: OrderRequestDto): Promise<OrderQuoteDto> {
      return unwrap(await api.POST('/api/v1/student/orders/quote', { body }));
    },

    /**
     * Places an order. A total of 0 (for example a 100% promo code) is paid
     * at once and enrols the student; otherwise the order waits for payment.
     */
    async place(body: OrderRequestDto): Promise<OrderDto> {
      return unwrap(await api.POST('/api/v1/student/orders', { body }));
    },

    /** My orders, newest first. */
    async list(page = 1, pageSize = 50) {
      return unwrap(
        await api.GET('/api/v1/student/orders', { params: { query: { page, pageSize } } }),
      );
    },

    async get(orderId: string | number): Promise<OrderDto> {
      return unwrap(await api.GET('/api/v1/student/orders/{orderId}', order(orderId)));
    },

    /** Cancels an order that is not paid yet. */
    async cancel(orderId: string | number): Promise<OrderDto> {
      return unwrap(await api.POST('/api/v1/student/orders/{orderId}/cancel', order(orderId)));
    },
  };
}

export type OrdersApi = ReturnType<typeof createOrdersApi>;

export function useOrdersApi(): OrdersApi {
  const api = useApi();
  return useMemo(() => createOrdersApi(api), [api]);
}

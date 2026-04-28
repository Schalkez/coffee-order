import type { OrderStatus } from './types';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  preparing: 'Đang pha chế',
  done: 'Hoàn tất',
};

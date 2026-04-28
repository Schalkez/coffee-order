export const ORDER_STATUSES = ['pending', 'preparing', 'done'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Category = {
  id: number;
  name: string;
  sort_order: number;
};

export type MenuItem = {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
  category_id: number | null;
};

export type CafeTable = {
  id: number;
  name: string;
};

export type OrderItem = {
  item_id: number;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
};

export type Order = {
  id: number;
  table_id: number;
  table_name: string | null;
  status: OrderStatus;
  created_at: string;
  items: OrderItem[];
  total: number;
};

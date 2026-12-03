export type UserRole = "customer" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  image: string;
  stockQuantity: number;
  category: {
    _id: string;
    name: string;
    slug: string;
  };
}

export interface CartLine {
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  stockQuantity: number;
  category: Product["category"];
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  items: CartLine[];
  subtotal: number;
  itemCount: number;
}

export interface DeliveryAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  county: string;
  deliveryNotes: string;
}

export type OrderStatus =
  | "pending_payment"
  | "payment_failed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Order {
  _id: string;
  orderNumber: string;
  customer: string | { _id: string; name: string; email: string };
  items: Array<{
    product: string;
    name: string;
    image: string;
    unitPrice: number;
    quantity: number;
  }>;
  deliveryAddress: DeliveryAddress;
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus:
    | "pending"
    | "failed"
    | "abandoned"
    | "succeeded"
    | "refunded";
  createdAt: string;
}

export type PaymentStatus =
  | "pending"
  | "failed"
  | "abandoned"
  | "succeeded";

export interface PaymentVerification {
  status: PaymentStatus;
  orderId: string;
  orderNumber: string;
  needsRefund: boolean;
}

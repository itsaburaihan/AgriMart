// Base URL of the FastAPI backend. Change it in .env.local (see .env.example)
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {}

// ---- Types (match the FastAPI contract) ----

export type Role = "admin" | "customer"; // admin = the single seller

export type User = {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  role: Role;
};

export const CATEGORIES = [
  "Grains",
  "Vegetables",
  "Fruits",
  "Seeds",
  "Fertilizer",
  "Oils",
  "Dairy",
  "Spices",
] as const;

export type Product = {
  id: number;
  name: string;
  category: string;
  description: string | null;
  price: number; // in BDT
  unit: string; // e.g. kg, piece, litre, packet, bag
  stock: number;
  image_url: string | null;
  is_active: boolean;
};

export type ProductInput = {
  name: string;
  category: string;
  description?: string;
  price: number;
  unit: string;
  stock: number;
  image_url?: string;
};

export type CartItem = {
  id: number;
  product_id: number;
  name: string;
  price: number;
  image_url: string | null;
  quantity: number;
  subtotal: number;
  stock: number;
};

export type Cart = {
  items: CartItem[];
  total: number;
};

export type OrderStatus =
  | "Pending"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export type OrderItem = {
  product_id: number;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
};

export type Order = {
  id: number | string;
  customer_name?: string;
  customer?: string;
  customer_email?: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  address: string;
  phone: string;
  payment_method: string;
  created_at?: string;
  date?: string;
  history?: { status: OrderStatus; created_at: string }[];
};

// ---- Low-level request helper ----

function authToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("agrimart_token");
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown })?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d: { msg?: string }) => d.msg ?? "Invalid input")
      .join(", ");
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(
  path: string,
  opts: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  let res: Response;
  try {
    const headers: Record<string, string> = {};
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (opts.auth) {
      const token = authToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check that the FastAPI backend is running."
    );
  }

  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(parseError(data));
  return data as T;
}

export function get<T>(path: string, auth = false): Promise<T> {
  return request<T>(path, { auth });
}

export function postJson<T>(path: string, body: unknown, auth = false): Promise<T> {
  return request<T>(path, { method: "POST", body, auth });
}

export function putJson<T>(path: string, body: unknown, auth = true): Promise<T> {
  return request<T>(path, { method: "PUT", body, auth });
}

export function patchJson<T>(path: string, body: unknown, auth = true): Promise<T> {
  return request<T>(path, { method: "PATCH", body, auth });
}

export function del<T>(path: string, auth = true): Promise<T> {
  return request<T>(path, { method: "DELETE", auth });
}

// ---- Auth ----

export type LoginResponse = {
  access_token: string;
  token_type: string;
  role: Role;
};

export function registerCustomer(body: {
  identifier: string;
  password: string;
}): Promise<User> {
  return postJson<User>("/auth/register", body);
}

export function login(body: { identifier: string; password: string }): Promise<LoginResponse> {
  return postJson<LoginResponse>("/auth/login", body);
}

export function getMe(): Promise<User> {
  return get<User>("/auth/me", true);
}

export function updateMe(body: {
  name?: string;
  phone?: string;
  address?: string;
}): Promise<User> {
  return putJson<User>("/users/me", body);
}

export function changePassword(body: {
  current_password: string;
  new_password: string;
}): Promise<unknown> {
  return postJson("/auth/change-password", body, true);
}

// ---- Products (public read, admin write) ----

export function getProducts(params?: {
  search?: string;
  category?: string;
}): Promise<Product[]> {
  const q = new URLSearchParams();
  if (params?.search) q.set("search", params.search);
  if (params?.category) q.set("category", params.category);
  const suffix = q.toString() ? `?${q.toString()}` : "";
  return get<Product[]>(`/products${suffix}`);
}

export function getProduct(id: number): Promise<Product> {
  return get<Product>(`/products/${id}`);
}

export function createProduct(body: ProductInput): Promise<Product> {
  return postJson<Product>("/products", body, true);
}

export function updateProduct(id: number, body: ProductInput): Promise<Product> {
  return putJson<Product>(`/products/${id}`, body, true);
}

export function deleteProduct(id: number): Promise<unknown> {
  return del(`/products/${id}`);
}

// ---- Cart (customer) ----

export function getCart(): Promise<Cart> {
  return get<Cart>("/cart", true);
}

export function addToCart(product_id: number, quantity = 1): Promise<Cart> {
  return postJson<Cart>("/cart/items", { product_id, quantity }, true);
}

export function updateCartItem(item_id: number, quantity: number): Promise<CartItem> {
  return putJson<CartItem>(`/cart/items/${item_id}`, { quantity }, true);
}

export function removeCartItem(item_id: number): Promise<unknown> {
  return del(`/cart/items/${item_id}`);
}

export function clearCart(): Promise<unknown> {
  return del("/cart");
}

// ---- Orders ----

export function createOrder(body: {
  customer_name: string;
  address: string;
  phone: string;
  payment_method: "cod";
}): Promise<Order> {
  return postJson<Order>("/orders", body, true);
}

export function getMyOrders(): Promise<Order[]> {
  return get<Order[]>("/orders/me", true);
}

export function getAllOrders(): Promise<Order[]> {
  return get<Order[]>("/orders", true);
}

export function getOrder(id: number | string): Promise<Order> {
  return get<Order>(`/orders/${id}`, true);
}

export function updateOrderStatus(
  id: number | string,
  status: OrderStatus
): Promise<Order> {
  return patchJson<Order>(`/orders/${id}/status`, { status });
}

// ---- Small helpers ----

export const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

export function orderDate(o: Order): string {
  const raw = o.created_at ?? o.date ?? "";
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function orderCustomer(o: Order): string {
  return o.customer_name ?? o.customer ?? o.customer_email ?? "Customer";
}

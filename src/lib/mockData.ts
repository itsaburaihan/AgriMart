// TEMPORARY sample data. Later we will replace these with calls to the FastAPI backend.
export type Product = {
  id: number;
  name: string;
  category: string;
  price: number; // in BDT
  stock: number;
};

export type OrderStatus =
  | "Pending"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type Order = {
  id: string;
  customer: string;
  mine: boolean; // true = belongs to the logged-in customer
  total: number;
  items: number;
  status: OrderStatus;
  date: string;
};

export const categories = ["Grains", "Seeds", "Fertilizer", "Fruits", "Oils"];

export const statuses: OrderStatus[] = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export const initialProducts: Product[] = [
  { id: 1, name: "Miniket Rice 5kg", category: "Grains", price: 460, stock: 120 },
  { id: 2, name: "Hybrid Tomato Seeds", category: "Seeds", price: 180, stock: 8 },
  { id: 3, name: "Organic Compost 10kg", category: "Fertilizer", price: 650, stock: 34 },
  { id: 4, name: "Himsagar Mango 5kg", category: "Fruits", price: 750, stock: 5 },
  { id: 5, name: "Mustard Oil 1L", category: "Oils", price: 320, stock: 60 },
  { id: 6, name: "Red Lentil (Masur) 2kg", category: "Grains", price: 290, stock: 75 },
  { id: 7, name: "Urea Fertilizer 5kg", category: "Fertilizer", price: 240, stock: 9 },
  { id: 8, name: "Cucumber Seeds", category: "Seeds", price: 120, stock: 48 },
];

export const initialOrders: Order[] = [
  { id: "AM-1008", customer: "Rahim Uddin", mine: false, total: 1240, items: 3, status: "Pending", date: "2026-12-07" },
  { id: "AM-1007", customer: "Nusrat Jahan", mine: true, total: 750, items: 1, status: "Processing", date: "2026-12-06" },
  { id: "AM-1006", customer: "Karim Mia", mine: false, total: 2300, items: 5, status: "Shipped", date: "2026-12-05" },
  { id: "AM-1005", customer: "Nusrat Jahan", mine: true, total: 920, items: 2, status: "Delivered", date: "2026-12-02" },
  { id: "AM-1004", customer: "Sadia Akter", mine: false, total: 460, items: 1, status: "Delivered", date: "2026-12-01" },
  { id: "AM-1003", customer: "Hasan Ali", mine: false, total: 1480, items: 4, status: "Cancelled", date: "2026-11-29" },
  { id: "AM-1002", customer: "Nusrat Jahan", mine: true, total: 640, items: 2, status: "Delivered", date: "2026-11-25" },
];

export const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

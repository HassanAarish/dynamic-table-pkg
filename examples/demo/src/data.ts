export interface User {
  id: number;
  name: string;
  email: string;
  role: "Admin" | "Editor" | "Viewer";
  status: "Active" | "Invited" | "Suspended";
}

export interface Product {
  id: string;
  title: string;
  category: string;
  price: number;
  stock: number;
}

const FIRST = ["Ava", "Liam", "Noah", "Emma", "Mia", "Omar", "Zara", "Ethan", "Sara", "Ali", "Lena", "Hugo"];
const LAST = ["Khan", "Smith", "Garcia", "Chen", "Ahmed", "Rossi", "Silva", "Novak", "Kim", "Brown"];
const ROLES: User["role"][] = ["Admin", "Editor", "Viewer", "Viewer"];
const STATUSES: User["status"][] = ["Active", "Active", "Active", "Invited", "Suspended"];

/** 48 made-up users for the client-side example. */
export const users: User[] = Array.from({ length: 48 }, (_, i) => {
  const first = FIRST[i % FIRST.length];
  const last = LAST[(i * 7) % LAST.length];
  return {
    id: i + 1,
    name: `${first} ${last}`,
    email: `${first}.${last}${i + 1}@example.com`.toLowerCase(),
    role: ROLES[(i * 3) % ROLES.length],
    status: STATUSES[(i * 5) % STATUSES.length],
  };
});

const ADJECTIVES = ["Classic", "Smart", "Compact", "Wireless", "Ergonomic", "Premium", "Portable", "Eco"];
const ITEMS: [item: string, category: string][] = [
  ["Keyboard", "Accessories"],
  ["Mouse", "Accessories"],
  ["Monitor", "Displays"],
  ["Desk Lamp", "Office"],
  ["Headphones", "Audio"],
  ["Webcam", "Accessories"],
  ["Chair", "Furniture"],
  ["Speaker", "Audio"],
];

/** 237 made-up products: the "database" behind the fake server API. */
export const products: Product[] = Array.from({ length: 237 }, (_, i) => {
  const [item, category] = ITEMS[(i * 3) % ITEMS.length];
  return {
    id: `P-${String(i + 1).padStart(4, "0")}`,
    title: `${ADJECTIVES[i % ADJECTIVES.length]} ${item}`,
    category,
    price: 9.99 + ((i * 37) % 400),
    stock: (i * 13) % 120,
  };
});

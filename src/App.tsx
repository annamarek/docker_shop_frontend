import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useNavigate,
  useParams
} from "react-router-dom";

type Lang = "en" | "uk";
type Role = "Admin" | "Customer";
type Product = { id: number; name: string; description: string; price: number; category: string };
type Category = { id: number; name: string };
type Account = { id: number; name: string; email: string; role: Role };
type Order = {
  id: number;
  userId: number;
  status: "Pending" | "Paid" | "Shipped" | "Cancelled";
  items: Array<{ productId: number; quantity: number }>;
};
type User = { sub: number; email: string; role: Role; name: string };

const api = {
  auth: import.meta.env.VITE_AUTH_API_URL || "http://localhost:4001",
  user: import.meta.env.VITE_USER_API_URL || "http://localhost:4002",
  product: import.meta.env.VITE_PRODUCT_API_URL || "http://localhost:4003",
  order: import.meta.env.VITE_ORDER_API_URL || "http://localhost:4004"
};

const dictionary: Record<Lang, Record<string, string>> = {
  en: {
    login: "Login",
    register: "Register",
    logout: "Logout",
    catalog: "Catalog",
    cart: "Cart",
    myOrders: "My orders",
    adminPanel: "Admin panel",
    language: "Language",
    addToCart: "Add to cart",
    details: "Details",
    createProduct: "Create product",
    createCategory: "Create category",
    manageUsers: "Manage users",
    makeAdmin: "Make admin",
    makeCustomer: "Make customer",
    manageOrders: "Manage orders",
    search: "Search",
    category: "Category",
    save: "Save",
    status: "Status",
    quantity: "Quantity",
    noData: "No data",
    authRequired: "Please login first",
    forbidden: "Access denied",
    productPage: "Product details",
    userRole: "Role",
    clearCart: "Clear cart",
    createOrder: "Create order"
  },
  uk: {
    login: "Вхід",
    register: "Реєстрація",
    logout: "Вийти",
    catalog: "Каталог",
    cart: "Кошик",
    myOrders: "Мої замовлення",
    adminPanel: "Панель адміністратора",
    language: "Мова",
    addToCart: "Додати в кошик",
    details: "Деталі",
    createProduct: "Створити продукт",
    createCategory: "Створити категорію",
    manageUsers: "Керування користувачами",
    makeAdmin: "Зробити адміністратором",
    makeCustomer: "Зробити користувачем",
    manageOrders: "Керування замовленнями",
    search: "Пошук",
    category: "Категорія",
    save: "Зберегти",
    status: "Статус",
    quantity: "Кількість",
    noData: "Немає даних",
    authRequired: "Спочатку увійдіть",
    forbidden: "Доступ заборонено",
    productPage: "Деталі продукту",
    userRole: "Роль",
    clearCart: "Очистити кошик",
    createOrder: "Створити замовлення"
  }
};

const parseToken = (token: string | null): User | null => {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const parsed = JSON.parse(atob(payload)) as User;
    return parsed;
  } catch {
    return null;
  }
};

async function request<T>(
  url: string,
  opts: RequestInit,
  lang: Lang
): Promise<{ data: T | null; error: string | null }> {
  const response = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": lang,
      ...(opts.headers || {})
    }
  });

  if (response.status === 204) return { data: null, error: null };
  const payload = (await response.json()) as T & { message?: string };
  if (!response.ok) return { data: null, error: payload.message || "Request failed" };
  return { data: payload, error: null };
}

function App() {
  const [lang, setLang] = useState<Lang>((localStorage.getItem("lang") as Lang) || "en");
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [cart, setCart] = useState<Array<{ productId: number; quantity: number }>>(
    JSON.parse(localStorage.getItem("cart") || "[]")
  );
  const user = useMemo(() => parseToken(token), [token]);
  const t = (key: string) => dictionary[lang][key] || key;

  useEffect(() => localStorage.setItem("lang", lang), [lang]);
  useEffect(() => localStorage.setItem("token", token || ""), [token]);
  useEffect(() => localStorage.setItem("cart", JSON.stringify(cart)), [cart]);

  const authHeader: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const onLogout = () => {
    setToken(null);
    localStorage.removeItem("token");
  };

  return (
    <BrowserRouter>
      <div className="app">
        <header>
          <nav>
            <Link to="/">{t("catalog")}</Link>
            {!token && <Link to="/login">{t("login")}</Link>}
            {!token && <Link to="/register">{t("register")}</Link>}
            {token && <Link to="/cart">{t("cart")}</Link>}
            {token && <Link to="/my-orders">{t("myOrders")}</Link>}
            {user?.role === "Admin" && <Link to="/admin">{t("adminPanel")}</Link>}
            {token && (
              <button type="button" onClick={onLogout}>
                {t("logout")}
              </button>
            )}
          </nav>
          <div>
            <label>{t("language")}: </label>
            <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              <option value="en">English</option>
              <option value="uk">Українська</option>
            </select>
          </div>
        </header>

        <main>
          <Routes>
            <Route
              path="/"
              element={
                <CatalogPage lang={lang} t={t} onAddToCart={(id) => setCart((prev) => [...prev, { productId: id, quantity: 1 }])} />
              }
            />
            <Route path="/product/:id" element={<ProductPage lang={lang} t={t} />} />
            <Route path="/login" element={<AuthPage mode="login" lang={lang} t={t} setToken={setToken} />} />
            <Route path="/register" element={<AuthPage mode="register" lang={lang} t={t} setToken={setToken} />} />
            <Route
              path="/cart"
              element={
                <Protected token={token} t={t}>
                  <CartPage lang={lang} t={t} cart={cart} setCart={setCart} authHeader={authHeader} />
                </Protected>
              }
            />
            <Route
              path="/my-orders"
              element={
                <Protected token={token} t={t}>
                  <OrdersPage lang={lang} t={t} authHeader={authHeader} />
                </Protected>
              }
            />
            <Route
              path="/admin"
              element={
                <Protected token={token} t={t} role={user?.role}>
                  <AdminPage lang={lang} t={t} authHeader={authHeader} />
                </Protected>
              }
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

function Protected({
  token,
  role,
  t,
  children
}: {
  token: string | null;
  role?: Role;
  t: (k: string) => string;
  children: ReactNode;
}) {
  if (!token) return <p>{t("authRequired")}</p>;
  if (role && role !== "Admin") return <p>{t("forbidden")}</p>;
  return <>{children}</>;
}

function AuthPage({
  mode,
  lang,
  t,
  setToken
}: {
  mode: "login" | "register";
  lang: Lang;
  t: (k: string) => string;
  setToken: (v: string | null) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const nav = useNavigate();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const body =
      mode === "register"
        ? { name, email, password }
        : {
            email,
            password
          };
    const { data, error } = await request<{ token?: string; message?: string }>(
      `${api.auth}/${mode}`,
      { method: "POST", body: JSON.stringify(body) },
      lang
    );
    if (error) return setMessage(error);
    if (data?.token) {
      setToken(data.token);
      nav("/");
      return;
    }
    setMessage(data?.message || "");
  };

  return (
    <section>
      <h2>{t(mode)}</h2>
      <form onSubmit={onSubmit} className="form">
        {mode === "register" && <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />}
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit">{t(mode)}</button>
      </form>
      <p>{message}</p>
    </section>
  );
}

function CatalogPage({
  lang,
  t,
  onAddToCart
}: {
  lang: Lang;
  t: (k: string) => string;
  onAddToCart: (id: number) => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  const load = async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    const { data } = await request<{ products: Product[] }>(
      `${api.product}/products?${params.toString()}`,
      { method: "GET" },
      lang
    );
    setProducts(data?.products || []);
  };

  useEffect(() => {
    void load();
  }, [lang]);

  return (
    <section>
      <h2>{t("catalog")}</h2>
      <div className="row">
        <input placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
        <input placeholder={t("category")} value={category} onChange={(e) => setCategory(e.target.value)} />
        <button onClick={load}>{t("search")}</button>
      </div>
      <div className="grid">
        {products.map((p) => (
          <article key={p.id}>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <p>${p.price}</p>
            <p>{t("category")}: {p.category}</p>
            <div className="row">
              <Link to={`/product/${p.id}`}>{t("details")}</Link>
              <button onClick={() => onAddToCart(p.id)}>{t("addToCart")}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ProductPage({ lang, t }: { lang: Lang; t: (k: string) => string }) {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      const { data, error: err } = await request<{ product: Product }>(
        `${api.product}/products/${id}`,
        { method: "GET" },
        lang
      );
      if (err) setError(err);
      setProduct(data?.product || null);
    };
    void load();
  }, [id, lang]);

  if (error) return <p>{error}</p>;
  if (!product) return <p>{t("noData")}</p>;
  return (
    <section>
      <h2>{t("productPage")}</h2>
      <h3>{product.name}</h3>
      <p>{product.description}</p>
      <p>${product.price}</p>
      <p>{product.category}</p>
    </section>
  );
}

function CartPage({
  lang,
  t,
  cart,
  setCart,
  authHeader
}: {
  lang: Lang;
  t: (k: string) => string;
  cart: Array<{ productId: number; quantity: number }>;
  setCart: React.Dispatch<React.SetStateAction<Array<{ productId: number; quantity: number }>>>;
  authHeader: Record<string, string>;
}) {
  const [message, setMessage] = useState("");
  const nav = useNavigate();

  const createOrder = async () => {
    if (!cart.length) return;
    const { error } = await request<{ order: Order }>(
      `${api.order}/orders`,
      { method: "POST", headers: authHeader, body: JSON.stringify({ items: cart }) },
      lang
    );
    if (error) return setMessage(error);
    setCart([]);
    setMessage("OK");
    nav("/my-orders");
  };

  return (
    <section>
      <h2>{t("cart")}</h2>
      {cart.map((item, idx) => (
        <p key={`${item.productId}-${idx}`}>
          Product #{item.productId} / {t("quantity")}: {item.quantity}
        </p>
      ))}
      {!cart.length && <p>{t("noData")}</p>}
      <div className="row">
        <button onClick={() => setCart([])}>{t("clearCart")}</button>
        <button onClick={createOrder}>{t("createOrder")}</button>
      </div>
      <p>{message}</p>
    </section>
  );
}

function OrdersPage({
  lang,
  t,
  authHeader
}: {
  lang: Lang;
  t: (k: string) => string;
  authHeader: Record<string, string>;
}) {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await request<{ orders: Order[] }>(
        `${api.order}/orders`,
        { method: "GET", headers: authHeader },
        lang
      );
      setOrders(data?.orders || []);
    };
    void load();
  }, [lang]);

  return (
    <section>
      <h2>{t("myOrders")}</h2>
      {orders.map((o) => (
        <article key={o.id}>
          <p>ID: {o.id}</p>
          <p>{t("status")}: {o.status}</p>
        </article>
      ))}
      {!orders.length && <p>{t("noData")}</p>}
    </section>
  );
}

function AdminPage({
  lang,
  t,
  authHeader
}: {
  lang: Lang;
  t: (k: string) => string;
  authHeader: Record<string, string>;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<Account[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [message, setMessage] = useState("");

  const loadOrders = async () => {
    const { data } = await request<{ orders: Order[] }>(
      `${api.order}/orders`,
      { method: "GET", headers: authHeader },
      lang
    );
    setOrders(data?.orders || []);
  };

  const loadUsers = async () => {
    const { data } = await request<{ users: Account[] }>(
      `${api.user}/users`,
      { method: "GET", headers: authHeader },
      lang
    );
    setUsers(data?.users || []);
  };

  const loadCategories = async () => {
    const { data } = await request<{ categories: Category[] }>(
      `${api.product}/categories`,
      { method: "GET" },
      lang
    );
    const loaded = data?.categories || [];
    setCategories(loaded);
    if (!category && loaded.length > 0) {
      setCategory(loaded[0].name);
    }
  };

  useEffect(() => {
    void loadOrders();
    void loadCategories();
    void loadUsers();
  }, [lang]);

  const createProduct = async () => {
    const { error } = await request<{ product: Product }>(
      `${api.product}/products`,
      {
        method: "POST",
        headers: authHeader,
        body: JSON.stringify({ name, description, price, category })
      },
      lang
    );
    setMessage(error || "OK");
  };

  const createCategory = async () => {
    if (!newCategory.trim()) return;
    const { data, error } = await request<{ category: Category }>(
      `${api.product}/categories`,
      { method: "POST", headers: authHeader, body: JSON.stringify({ name: newCategory }) },
      lang
    );
    if (error) return setMessage(error);
    setNewCategory("");
    if (data?.category) {
      setCategories((prev) => [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name)));
      setCategory(data.category.name);
    }
    setMessage("OK");
  };

  const updateStatus = async (id: number, status: Order["status"]) => {
    await request(
      `${api.order}/orders/${id}/status`,
      { method: "PATCH", headers: authHeader, body: JSON.stringify({ status }) },
      lang
    );
    await loadOrders();
  };

  const updateUserRole = async (id: number, role: Role) => {
    const { error } = await request<{ user: Account }>(
      `${api.user}/users/${id}/role`,
      { method: "PATCH", headers: authHeader, body: JSON.stringify({ role }) },
      lang
    );
    if (error) return setMessage(error);
    await loadUsers();
  };

  return (
    <section>
      <h2>{t("adminPanel")}</h2>
      <h3>{t("createProduct")}</h3>
      <div className="form">
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <input placeholder="Price" type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <button onClick={createProduct}>{t("save")}</button>
      </div>
      <h3>{t("createCategory")}</h3>
      <div className="form">
        <input placeholder={t("category")} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
        <button onClick={createCategory}>{t("save")}</button>
      </div>
      <p>{message}</p>

      <h3>{t("manageOrders")}</h3>
      {orders.map((o) => (
        <article key={o.id}>
          <p>ID: {o.id} / {t("status")}: {o.status}</p>
          <div className="row">
            {(["Pending", "Paid", "Shipped", "Cancelled"] as Array<Order["status"]>).map((s) => (
              <button key={s} onClick={() => updateStatus(o.id, s)}>
                {s}
              </button>
            ))}
          </div>
        </article>
      ))}

      <h3>{t("manageUsers")}</h3>
      {users.map((u) => (
        <article key={u.id}>
          <p>
            ID: {u.id} / {u.email} / {t("userRole")}: {u.role}
          </p>
          <div className="row">
            <button onClick={() => updateUserRole(u.id, "Admin")}>{t("makeAdmin")}</button>
            <button onClick={() => updateUserRole(u.id, "Customer")}>{t("makeCustomer")}</button>
          </div>
        </article>
      ))}
    </section>
  );
}

export default App;

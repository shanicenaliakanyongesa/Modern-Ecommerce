import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../api";
import type { Category, Order, Product, UserRole } from "../types";

type AdminStats = {
  products: number;
  categories: number;
  customers: number;
  orders: number;
  sales: number;
};

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
};

type AdminOrder = Omit<Order, "customer"> & {
  customer: { _id: string; name: string; email: string } | string;
};

type ProductDraft = {
  name: string;
  description: string;
  price: string;
  image: string;
  stockQuantity: string;
  categoryId: string;
};

type CategoryDraft = {
  name: string;
  description: string;
  image: string;
};

const emptyProductDraft: ProductDraft = {
  name: "",
  description: "",
  price: "",
  image: "",
  stockQuantity: "0",
  categoryId: "",
};

const emptyCategoryDraft: CategoryDraft = {
  name: "",
  description: "",
  image: "",
};

const money = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0,
});

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/10";

function Notice({
  children,
  kind = "error",
}: {
  children: string;
  kind?: "error" | "success";
}) {
  return (
    <p
      className={`rounded-xl px-4 py-3 text-sm ${
        kind === "success"
          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border border-rose-200 bg-rose-50 text-rose-800"
      }`}
      role={kind === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

function statusOptions(status: Order["status"]): Order["status"][] {
  if (status === "processing") return ["shipped", "cancelled"];
  if (status === "shipped") return ["delivered"];
  if (status === "pending_payment" || status === "payment_failed") {
    return ["cancelled"];
  }
  return [];
}

export function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [productId, setProductId] = useState<string | null>(null);
  const [productDraft, setProductDraft] =
    useState<ProductDraft>(emptyProductDraft);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] =
    useState<CategoryDraft>(emptyCategoryDraft);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    void Promise.all([
      apiRequest<AdminStats>("/admin/stats", { signal: controller.signal }),
      apiRequest<{ products: Product[] }>("/admin/products", {
        signal: controller.signal,
      }),
      apiRequest<{ categories: Category[] }>("/admin/categories", {
        signal: controller.signal,
      }),
      apiRequest<{ users: AdminUser[] }>("/admin/users", {
        signal: controller.signal,
      }),
      apiRequest<{ orders: AdminOrder[] }>("/admin/orders", {
        signal: controller.signal,
      }),
    ])
      .then(([nextStats, productResult, categoryResult, userResult, orderResult]) => {
        setStats(nextStats);
        setProducts(productResult.products);
        setCategories(categoryResult.categories);
        setUsers(userResult.users);
        setOrders(orderResult.orders);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load the admin dashboard.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (!productDraft.categoryId && categories.length > 0) {
      setProductDraft((current) => ({
        ...current,
        categoryId: categories[0]._id,
      }));
    }
  }, [categories, productDraft.categoryId]);

  async function perform(
    action: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> {
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(successMessage);
      setReload((value) => value + 1);
      return true;
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The requested change could not be completed.",
      );
      return false;
    }
  }

  function editProduct(product: Product) {
    setProductId(product._id);
    setProductDraft({
      name: product.name,
      description: product.description,
      price: String(product.price),
      image: product.image,
      stockQuantity: String(product.stockQuantity),
      categoryId: product.category._id,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProduct(true);
    const payload = {
      ...productDraft,
      price: Number(productDraft.price),
      stockQuantity: Number(productDraft.stockQuantity),
    };
    try {
      const saved = await perform(
        () =>
          apiRequest(
            productId ? `/admin/products/${productId}` : "/admin/products",
            { method: productId ? "PATCH" : "POST", body: payload },
          ),
        productId ? "Product updated." : "Product created.",
      );
      if (saved) {
        setProductId(null);
        setProductDraft(emptyProductDraft);
      }
    } finally {
      setSavingProduct(false);
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingCategory(true);
    try {
      const saved = await perform(
        () =>
          apiRequest(
            categoryId
              ? `/admin/categories/${categoryId}`
              : "/admin/categories",
            { method: categoryId ? "PATCH" : "POST", body: categoryDraft },
          ),
        categoryId ? "Category updated." : "Category created.",
      );
      if (saved) {
        setCategoryId(null);
        setCategoryDraft(emptyCategoryDraft);
      }
    } finally {
      setSavingCategory(false);
    }
  }

  function editCategory(category: Category) {
    setCategoryId(category._id);
    setCategoryDraft({
      name: category.name,
      description: category.description,
      image: category.image,
    });
  }

  function removeProduct(product: Product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    void perform(
      () =>
        apiRequest<void>(`/admin/products/${product._id}`, {
          method: "DELETE",
        }),
      "Product deleted.",
    );
  }

  function removeCategory(category: Category) {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    void perform(
      () =>
        apiRequest<void>(`/admin/categories/${category._id}`, {
          method: "DELETE",
        }),
      "Category deleted.",
    );
  }

  function changeOrderStatus(order: AdminOrder, status: Order["status"]) {
    void perform(
      () =>
        apiRequest(`/admin/orders/${order._id}/status`, {
          method: "PATCH",
          body: { status },
        }),
      `Order ${order.orderNumber} updated.`,
    );
  }

  function changeUserRole(user: AdminUser) {
    const role = user.role === "admin" ? "customer" : "admin";
    void perform(
      () =>
        apiRequest(`/admin/users/${user._id}/role`, {
          method: "PATCH",
          body: { role },
        }),
      `${user.name} is now ${role}.`,
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
            ShopSmart management
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
            Admin dashboard
          </h1>
        </div>
        <button
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-ink hover:border-accent hover:text-accent"
          onClick={() => setReload((value) => value + 1)}
          type="button"
        >
          Refresh data
        </button>
      </div>

      {error && <div className="mt-6"><Notice>{error}</Notice></div>}
      {notice && <div className="mt-6"><Notice kind="success">{notice}</Notice></div>}
      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading admin data...</p>
      ) : (
        <>
          {stats && (
            <section
              aria-label="Store statistics"
              className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-5"
            >
              {[
                ["Products", stats.products],
                ["Categories", stats.categories],
                ["Customers", stats.customers],
                ["Orders", stats.orders],
                ["Sales", money.format(stats.sales)],
              ].map(([label, value]) => (
                <article className="rounded-2xl border border-slate-200 bg-white p-4" key={label}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                  <p className="mt-2 text-xl font-extrabold text-ink">{value}</p>
                </article>
              ))}
            </section>
          )}

          <section className="mt-8 grid gap-6 lg:grid-cols-2">
            <form
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
              onSubmit={(event) => void saveProduct(event)}
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-ink">
                  {productId ? "Edit product" : "Add a product"}
                </h2>
                {productId && (
                  <button
                    className="text-sm font-semibold text-slate-500 hover:text-ink"
                    onClick={() => {
                      setProductId(null);
                      setProductDraft(emptyProductDraft);
                    }}
                    type="button"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
              {categories.length === 0 && (
                <Notice>Create a category before adding products.</Notice>
              )}
              <label className="block text-sm font-semibold text-slate-700">
                Product name
                <input
                  className={inputClass}
                  maxLength={120}
                  onChange={(event) => setProductDraft({ ...productDraft, name: event.target.value })}
                  required
                  value={productDraft.name}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Description
                <textarea
                  className={inputClass}
                  maxLength={2000}
                  onChange={(event) => setProductDraft({ ...productDraft, description: event.target.value })}
                  required
                  rows={3}
                  value={productDraft.description}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">
                  Price (KES)
                  <input
                    className={inputClass}
                    min="0"
                    onChange={(event) => setProductDraft({ ...productDraft, price: event.target.value })}
                    required
                    step="1"
                    type="number"
                    value={productDraft.price}
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Stock quantity
                  <input
                    className={inputClass}
                    min="0"
                    onChange={(event) => setProductDraft({ ...productDraft, stockQuantity: event.target.value })}
                    required
                    step="1"
                    type="number"
                    value={productDraft.stockQuantity}
                  />
                </label>
              </div>
              <label className="block text-sm font-semibold text-slate-700">
                Image URL
                <input
                  className={inputClass}
                  onChange={(event) => setProductDraft({ ...productDraft, image: event.target.value })}
                  required
                  type="url"
                  value={productDraft.image}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Category
                <select
                  className={inputClass}
                  onChange={(event) => setProductDraft({ ...productDraft, categoryId: event.target.value })}
                  required
                  value={productDraft.categoryId}
                >
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <button
                className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                disabled={savingProduct || categories.length === 0}
                type="submit"
              >
                {savingProduct ? "Saving..." : productId ? "Save product" : "Create product"}
              </button>
            </form>

            <form
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
              onSubmit={(event) => void saveCategory(event)}
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-ink">
                  {categoryId ? "Edit category" : "Add a category"}
                </h2>
                {categoryId && (
                  <button
                    className="text-sm font-semibold text-slate-500 hover:text-ink"
                    onClick={() => {
                      setCategoryId(null);
                      setCategoryDraft(emptyCategoryDraft);
                    }}
                    type="button"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
              <label className="block text-sm font-semibold text-slate-700">
                Category name
                <input
                  className={inputClass}
                  maxLength={100}
                  onChange={(event) => setCategoryDraft({ ...categoryDraft, name: event.target.value })}
                  required
                  value={categoryDraft.name}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Description
                <textarea
                  className={inputClass}
                  maxLength={500}
                  onChange={(event) => setCategoryDraft({ ...categoryDraft, description: event.target.value })}
                  required
                  rows={3}
                  value={categoryDraft.description}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Image URL
                <input
                  className={inputClass}
                  onChange={(event) => setCategoryDraft({ ...categoryDraft, image: event.target.value })}
                  required
                  type="url"
                  value={categoryDraft.image}
                />
              </label>
              <button
                className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                disabled={savingCategory}
                type="submit"
              >
                {savingCategory ? "Saving..." : categoryId ? "Save category" : "Create category"}
              </button>
            </form>
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold text-ink">Products and inventory</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr><th className="px-5 py-3">Product</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Price</th><th className="px-5 py-3">Stock</th><th className="px-5 py-3">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td className="px-5 py-3 font-semibold text-ink">{product.name}</td>
                      <td className="px-5 py-3 text-slate-600">{product.category.name}</td>
                      <td className="px-5 py-3">{money.format(product.price)}</td>
                      <td className="px-5 py-3">{product.stockQuantity}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-3">
                          <button className="font-semibold text-accent hover:underline" onClick={() => editProduct(product)} type="button">Edit</button>
                          <button className="font-semibold text-rose-700 hover:underline" onClick={() => removeProduct(product)} type="button">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold text-ink">Categories</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {categories.map((category) => (
                <div className="flex flex-wrap items-center justify-between gap-3 py-3" key={category._id}>
                  <div>
                    <p className="font-semibold text-ink">{category.name}</p>
                    <p className="text-sm text-slate-500">{category.description}</p>
                  </div>
                  <div className="flex gap-3">
                    <button className="text-sm font-semibold text-accent hover:underline" onClick={() => editCategory(category)} type="button">Edit</button>
                    <button className="text-sm font-semibold text-rose-700 hover:underline" onClick={() => removeCategory(category)} type="button">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold text-ink">Order management</h2>
            </div>
            {orders.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">No orders yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const customer =
                    typeof order.customer === "string"
                      ? order.customer
                      : `${order.customer.name} (${order.customer.email})`;
                  const options = statusOptions(order.status);
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4" key={order._id}>
                      <div>
                        <p className="font-bold text-ink">{order.orderNumber}</p>
                        <p className="mt-1 text-sm text-slate-500">{customer} · {money.format(order.total)}</p>
                        <p className="mt-1 text-xs capitalize text-slate-500">{order.status.replaceAll("_", " ")} · payment {order.paymentStatus}</p>
                      </div>
                      {options.length > 0 && (
                        <label className="text-xs font-semibold text-slate-600">
                          Update status
                          <select
                            className="ml-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            onChange={(event) => changeOrderStatus(order, event.target.value as Order["status"])}
                            value=""
                          >
                            <option disabled value="">Choose...</option>
                            {options.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                          </select>
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-bold text-ink">Customer management</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {users.map((user) => (
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" key={user._id}>
                  <div>
                    <p className="font-semibold text-ink">{user.name}</p>
                    <p className="text-sm text-slate-500">{user.email} · {user.phone || "No phone"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize text-slate-600">{user.role}</span>
                    <button
                      className="text-sm font-semibold text-accent hover:underline"
                      onClick={() => changeUserRole(user)}
                      type="button"
                    >
                      {user.role === "admin" ? "Make customer" : "Make admin"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

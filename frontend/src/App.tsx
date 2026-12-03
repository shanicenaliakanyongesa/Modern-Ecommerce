import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "./api";
import { AuthProvider, useAuth } from "./AuthContext";
import { CartProvider, useCart } from "./CartContext";
import { AdminPage } from "./pages/AdminPage";
import { StoreFooter } from "./components/StoreFooter";
import {
  AccountPage,
  AuthPage,
  CartPage,
  CheckoutPage,
  OrderDetailPage,
  PaymentCallbackPage,
  PaymentResultPage,
  ProductDetailPage,
} from "./pages/StorePages";
import type { Category, Product } from "./types";

type ProductListResponse = {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const pageSize = 12;
const homepageCategoryOrder = [
  "food-pantry",
  "beauty-care",
  "home-living",
  "electronics",
] as const;
const currency = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0,
});

function ProductCard({
  product,
  onView,
  onAdd,
  adding,
}: {
  product: Product;
  onView: (productId: string) => void;
  onAdd: (productId: string) => void;
  adding: boolean;
}) {
  const inStock = product.stockQuantity > 0;

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          alt={product.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
          src={product.image}
        />
        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
            inStock
              ? "bg-white/95 text-emerald-800"
              : "bg-slate-900/80 text-white"
          }`}
        >
          {inStock ? "In stock" : "Sold out"}
        </span>
      </div>
      <div className="p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">
          {product.category.name}
        </p>
        <h2 className="mt-2 line-clamp-1 text-base font-bold text-ink sm:text-lg">
          {product.name}
        </h2>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
          {product.description}
        </p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <div>
            <p className="font-extrabold text-ink">{currency.format(product.price)}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {inStock ? `${product.stockQuantity} available` : "Currently unavailable"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
              onClick={() => onView(product._id)}
              type="button"
            >
              View
            </button>
            <button
              className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!inStock || adding}
              onClick={() => onAdd(product._id)}
              type="button"
            >
              {adding ? "Adding..." : "Add"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function CategoryCarousel({
  categories,
  onSelectCategory,
}: {
  categories: Category[];
  onSelectCategory: (slug: string) => void;
}) {
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);

  if (categories.length === 0) {
    return (
      <div
        aria-label="Loading category images"
        className="aspect-[4/3] animate-pulse rounded-2xl bg-ink/10"
        role="status"
      />
    );
  }

  const activeCategory =
    categories.find((category) => category._id === activeCategoryId) ??
    categories.find((category) => category.slug === "food-pantry") ??
    categories[0];
  const activeIndex = categories.findIndex(
    (category) => category._id === activeCategory._id,
  );

  function showPrevious() {
    const index = (activeIndex - 1 + categories.length) % categories.length;
    setActiveCategoryId(categories[index]._id);
  }

  function showNext() {
    const index = (activeIndex + 1) % categories.length;
    setActiveCategoryId(categories[index]._id);
  }

  return (
    <div
      aria-label="Shop by category"
      aria-roledescription="carousel"
      className="relative isolate aspect-[4/3] overflow-hidden rounded-2xl border border-white/60 bg-slate-200 shadow-lg shadow-ink/10"
      role="region"
    >
      <img
        alt={`${activeCategory.name} collection`}
        className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
        key={activeCategory._id}
        src={activeCategory.image}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">
          In the ShopSmart collection
        </p>
        <div aria-live="polite" className="mt-2 max-w-sm">
          <h2 className="text-2xl font-extrabold sm:text-3xl">
            {activeCategory.name}
          </h2>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-white/85">
            {activeCategory.description}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <a
            className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-mint"
            href="#catalogue"
            onClick={() => onSelectCategory(activeCategory.slug)}
          >
            Shop this category
            <span aria-hidden="true">→</span>
          </a>
          <div className="flex items-center gap-2">
            <button
              aria-label="Previous category image"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-white/40 bg-ink/75 text-white transition hover:bg-white hover:text-ink"
              onClick={showPrevious}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              aria-label="Next category image"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-white/40 bg-ink/75 text-white transition hover:bg-white hover:text-ink"
              onClick={showNext}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1.5" role="group" aria-label="Choose category image">
            {categories.map((item, index) => (
              <button
                aria-label={`Show ${item.name} image`}
                aria-pressed={index === activeIndex}
                className={`h-1.5 rounded-full transition-all ${
                  index === activeIndex ? "w-7 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                }`}
                key={item._id}
                onClick={() => setActiveCategoryId(item._id)}
                type="button"
              />
            ))}
          </div>
          <span className="text-xs font-semibold tracking-widest text-white/80">
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(categories.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </div>
  );
}

function CataloguePage() {
  const location = useLocation();
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(
    () => new URLSearchParams(location.search).get("category") ?? "",
  );
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<ProductListResponse["pagination"]>({
    page: 1,
    limit: pageSize,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [cartMessage, setCartMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void apiRequest<{ categories: Category[] }>("/categories", {
      signal: controller.signal,
    })
      .then((result) => {
        setCategories(result.categories);
        setCategoryError(null);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setCategoryError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load categories.",
          );
        }
      });

    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
      sort,
    });
    if (search.trim()) query.set("search", search.trim());
    if (category) query.set("category", category);

    setLoading(true);
    setError(null);
    void apiRequest<ProductListResponse>(`/products?${query.toString()}`, {
      signal: controller.signal,
    })
      .then((result) => {
        setProducts(result.products);
        setPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setProducts([]);
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load the product catalogue.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [category, page, refresh, search, sort]);

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  function updateSort(value: string) {
    setSort(value);
    setPage(1);
  }

  const homepageCategories = homepageCategoryOrder
    .map((slug) => categories.find((item) => item.slug === slug))
    .filter((item): item is Category => item !== undefined);

  async function addProduct(productId: string) {
    if (!user) {
      navigate("/login", { state: { from: { pathname: "/" } } });
      return;
    }
    setAddingProductId(productId);
    setCartMessage(null);
    try {
      await addItem(productId);
      setCartMessage("Added to your cart.");
    } catch (requestError) {
      setCartMessage(
        requestError instanceof Error
          ? requestError.message
          : "Could not add this product to your cart.",
      );
    } finally {
      setAddingProductId(null);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-8">
      <section className="pt-5 sm:pt-8">
        <div className="grid gap-7 overflow-hidden rounded-2xl border border-ink/10 bg-mint p-5 sm:p-8 md:grid-cols-2 md:items-center lg:gap-10 lg:p-10">
          <div className="py-2 sm:py-4">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              <span aria-hidden="true" className="h-px w-7 bg-accent" />
              ShopSmart · Everyday edition
            </p>
            <h1 className="mt-4 max-w-xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Good things for
              <br className="hidden sm:block" /> everyday living.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
              Useful finds for the kitchen, home, personal care and the small
              routines that make a day feel like yours.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-accent/40 focus:ring-offset-2"
                href="#catalogue"
              >
                Explore the catalogue
              </a>
              <a
                className="inline-flex min-h-11 items-center rounded-md px-3 py-3 text-sm font-bold text-ink transition hover:text-accent"
                href="#categories"
              >
                Browse by category
                <span aria-hidden="true" className="ml-2">↓</span>
              </a>
            </div>
          </div>
          <CategoryCarousel
            categories={categories}
            onSelectCategory={updateCategory}
          />
        </div>
      </section>

      {homepageCategories.length > 0 && (
        <section className="pt-12 sm:pt-16" id="categories">
          <div className="mb-5 flex flex-col gap-2 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                Browse the collection
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                A good place to start
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-500">
              Explore the categories currently available in ShopSmart.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {homepageCategories.map((item) => (
              <a
                className="group overflow-hidden rounded-xl border border-ink/10 bg-white transition-colors hover:border-accent/40 hover:bg-mint/50"
                href="#catalogue"
                key={item._id}
                onClick={() => updateCategory(item.slug)}
              >
                <div className="aspect-[16/9] overflow-hidden bg-mint">
                  <img
                    alt=""
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                    src={item.image}
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-ink">
                      {item.name}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="text-lg text-accent transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-500">
                    {item.description}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="pt-12 sm:pt-16" id="catalogue">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                Find your next favourite
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
                Shop the collection
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {loading
                  ? "Finding something good..."
                  : `${pagination.total} ${pagination.total === 1 ? "item" : "items"} to explore`}
              </p>
            </div>
            <button
              className="self-start rounded-lg px-3 py-2 text-sm font-semibold text-accent transition hover:bg-emerald-50 sm:self-auto"
              onClick={() => setRefresh((value) => value + 1)}
              type="button"
            >
              Refresh catalogue
            </button>
          </div>

          <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-[1fr_0.7fr_0.7fr] sm:p-4">
            <label className="relative block">
              <span className="sr-only">Search products</span>
              <svg
                aria-hidden="true"
                className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/10"
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="Search products..."
                type="search"
                value={search}
              />
            </label>
            <label>
              <span className="sr-only">Filter by category</span>
              <select
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-accent focus:ring-2 focus:ring-accent/10"
                onChange={(event) => updateCategory(event.target.value)}
                value={category}
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item._id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort products</span>
              <select
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none focus:border-accent focus:ring-2 focus:ring-accent/10"
                onChange={(event) => updateSort(event.target.value)}
                value={sort}
              >
                <option value="newest">Sort: Newest</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="name-asc">Name: A to Z</option>
                <option value="name-desc">Name: Z to A</option>
              </select>
            </label>
          </div>

          {categoryError && (
            <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
              Categories could not be loaded: {categoryError}
            </p>
          )}
          {cartMessage && (
            <p
              className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                cartMessage.startsWith("Added")
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-rose-50 text-rose-800"
              }`}
              role="status"
            >
              {cartMessage}
            </p>
          )}

          {error ? (
            <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
              <h3 className="text-lg font-bold text-rose-900">
                We couldn’t load the catalogue
              </h3>
              <p className="mt-2 text-sm text-rose-700">{error}</p>
              <button
                className="mt-5 rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-800"
                onClick={() => setRefresh((value) => value + 1)}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : loading ? (
            <div
              aria-label="Loading products"
              className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              role="status"
            >
              {Array.from({ length: 8 }, (_, index) => (
                <div
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-white"
                  key={index}
                >
                  <div className="aspect-[4/3] animate-pulse bg-slate-100" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
                ✦
              </div>
              <h3 className="mt-4 text-lg font-bold text-ink">
                No products found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try another search or choose a different category.
              </p>
              <button
                className="mt-4 text-sm font-bold text-accent hover:underline"
                onClick={() => {
                  updateSearch("");
                  updateCategory("");
                }}
                type="button"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard
                    adding={addingProductId === product._id}
                    key={product._id}
                    onAdd={(productId) => void addProduct(productId)}
                    onView={(productId) => navigate(`/products/${productId}`)}
                    product={product}
                  />
                ))}
              </div>
              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Product pages"
                  className="mt-10 flex items-center justify-center gap-4"
                >
                  <button
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                    type="button"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-slate-600">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <button
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((value) => value + 1)}
                    type="button"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
      </section>
    </main>
  );
}

function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="py-20 text-center text-slate-500">Checking access...</p>;
  }
  if (!user) {
    return (
      <Navigate
        replace
        state={{ from: { pathname: location.pathname } }}
        to="/login"
      />
    );
  }
  if (adminOnly && user.role !== "admin") {
    return <Navigate replace to="/" />;
  }
  return children;
}

function AppLayout() {
  const { user, loading, error: authError, logout } = useAuth();
  const { cart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function signOut() {
    setLogoutError(null);
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (requestError) {
      setLogoutError(
        requestError instanceof Error
          ? requestError.message
          : "Could not contact the server to sign out.",
      );
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper">
        <div className="mx-auto flex min-h-[68px] max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-4 py-3 sm:flex-nowrap sm:gap-x-4 sm:px-8">
          <Link
            aria-label="ShopSmart home"
            className="inline-flex shrink-0 items-center gap-2.5"
            to="/"
          >
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-sm bg-accent font-display text-sm font-extrabold text-white"
            >
              S
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-ink">
              Shop<span className="text-accent">Smart</span>
            </span>
          </Link>
          <nav
            aria-label="Main navigation"
            className="flex flex-wrap items-center justify-end gap-x-1 gap-y-1 text-sm font-semibold text-slate-600 sm:gap-x-3 lg:gap-x-4"
          >
            <a
              className="hidden rounded-md px-2 py-2 transition hover:text-accent md:inline-flex"
              href="/#catalogue"
            >
              Shop
            </a>
            <a
              aria-label="Browse categories"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-mint hover:text-accent sm:h-9 sm:w-auto sm:px-2"
              href="/#categories"
              title="Browse categories"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect height="6" rx="1" width="6" x="4" y="4" />
                <rect height="6" rx="1" width="6" x="14" y="4" />
                <rect height="6" rx="1" width="6" x="4" y="14" />
                <rect height="6" rx="1" width="6" x="14" y="14" />
              </svg>
              <span className="sr-only sm:not-sr-only sm:ml-2">Categories</span>
            </a>
            <a
              aria-label="Search products"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-mint hover:text-accent sm:h-9 sm:w-auto sm:px-2"
              href="/#catalogue"
              title="Search products"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <span className="sr-only md:not-sr-only md:ml-2">Search</span>
            </a>
            {user && (
              <>
                <Link
                  aria-label={`Cart${cart.itemCount > 0 ? `, ${cart.itemCount} items` : ""}`}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-mint hover:text-accent sm:h-9 sm:w-auto sm:px-2"
                  title="Cart"
                  to="/cart"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.4L21 8H6" />
                    <circle cx="10" cy="20" r="1" />
                    <circle cx="18" cy="20" r="1" />
                  </svg>
                  <span className="sr-only sm:not-sr-only sm:ml-2">Cart</span>
                  {cart.itemCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-white sm:static sm:ml-1 sm:h-5 sm:min-w-5 sm:text-xs">
                      {cart.itemCount}
                    </span>
                  )}
                </Link>
                <Link
                  aria-label="Account"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-mint hover:text-accent sm:h-9 sm:w-auto sm:px-2"
                  title="Account"
                  to="/account"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20a7 7 0 0 1 14 0" />
                  </svg>
                  <span className="sr-only sm:not-sr-only sm:ml-2">Account</span>
                </Link>
                {user.role === "admin" && (
                  <Link
                    aria-label="Admin dashboard"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-mint hover:text-accent sm:h-9 sm:w-auto sm:px-2"
                    title="Admin dashboard"
                    to="/admin"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    >
                      <path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                    <span className="sr-only sm:not-sr-only sm:ml-2">Admin</span>
                  </Link>
                )}
                <button
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-mint hover:text-accent disabled:opacity-50 sm:h-9 sm:w-auto sm:border sm:border-ink/10 sm:px-2"
                  disabled={loading}
                  onClick={() => void signOut()}
                  title="Sign out"
                  type="button"
                >
                  <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                    <path d="M10 17l5-5-5-5M15 12H3m9-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" />
                  </svg>
                  <span className="sr-only sm:not-sr-only sm:ml-2">Sign out</span>
                </button>
              </>
            )}
            {!user && !loading && (
              <>
                <Link
                  className="rounded-md px-2 py-2 transition hover:text-accent"
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className="rounded-md bg-accent px-3 py-2 text-white transition hover:bg-accent-dark"
                  to="/register"
                >
                  <span className="sm:hidden">Join</span>
                  <span className="hidden sm:inline">Create account</span>
                </Link>
              </>
            )}
            {!user && loading && (
              <span className="text-xs text-slate-400" role="status">
                Loading account...
              </span>
            )}
          </nav>
        </div>
      </header>
      {(authError || logoutError) && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-8">
          <p
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {logoutError ?? authError}
          </p>
        </div>
      )}
      <Routes>
        <Route element={<CataloguePage />} path="/" />
        <Route element={<ProductDetailPage />} path="/products/:id" />
        <Route element={<AuthPage mode="login" />} path="/login" />
        <Route element={<AuthPage mode="register" />} path="/register" />
        <Route
          element={
            <ProtectedRoute>
              <CartPage />
            </ProtectedRoute>
          }
          path="/cart"
        />
        <Route
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
          path="/checkout"
        />
        <Route
          element={
            <ProtectedRoute>
              <PaymentCallbackPage />
            </ProtectedRoute>
          }
          path="/payment/callback"
        />
        <Route
          element={
            <ProtectedRoute>
              <PaymentResultPage routeStatus="success" />
            </ProtectedRoute>
          }
          path="/payment/success"
        />
        <Route
          element={
            <ProtectedRoute>
              <PaymentResultPage routeStatus="failure" />
            </ProtectedRoute>
          }
          path="/payment/failure"
        />
        <Route
          element={
            <ProtectedRoute>
              <PaymentResultPage routeStatus="pending" />
            </ProtectedRoute>
          }
          path="/payment/pending"
        />
        <Route
          element={
            <ProtectedRoute>
              <AccountPage />
            </ProtectedRoute>
          }
          path="/account"
        />
        <Route
          element={
            <ProtectedRoute>
              <OrderDetailPage />
            </ProtectedRoute>
          }
          path="/orders/:id"
        />
        <Route
          element={
            <ProtectedRoute adminOnly>
              <AdminPage />
            </ProtectedRoute>
          }
          path="/admin"
        />
        <Route
          element={
            <main className="mx-auto max-w-4xl px-4 py-20 text-center">
              <h1 className="text-3xl font-extrabold">Page not found</h1>
              <Link className="mt-4 inline-block font-bold text-accent" to="/">
                Return to ShopSmart
              </Link>
            </main>
          }
          path="*"
        />
      </Routes>
      {!location.pathname.startsWith("/admin") && <StoreFooter />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppLayout />
      </CartProvider>
    </AuthProvider>
  );
}

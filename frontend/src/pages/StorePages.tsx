import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../AuthContext";
import { useCart } from "../CartContext";
import type {
  DeliveryAddress,
  Order,
  PaymentStatus,
  PaymentVerification,
  Product,
} from "../types";

const money = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0,
});

function PageTitle({
  eyebrow,
  title,
  detail,
}: {
  eyebrow: string;
  title: string;
  detail?: string;
}) {
  return (
    <div className="mb-7">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
        {title}
      </h1>
      {detail && <p className="mt-2 text-sm text-slate-500">{detail}</p>}
    </div>
  );
}

function ErrorMessage({ children }: { children: string }) {
  return (
    <p
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
      role="alert"
    >
      {children}
    </p>
  );
}

function StatusBadge({ status }: { status: string }) {
  const good = ["succeeded", "processing", "shipped", "delivered"].includes(
    status,
  );
  const bad = ["failed", "payment_failed", "cancelled"].includes(status);
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${
        good
          ? "bg-emerald-50 text-emerald-800"
          : bad
            ? "bg-rose-50 text-rose-700"
            : "bg-amber-50 text-amber-800"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isRegister = mode === "register";
  const from = (location.state as { from?: { pathname?: string } } | null)?.from;

  if (loading) {
    return <p className="py-20 text-center text-slate-500">Checking your account...</p>;
  }
  if (user) {
    return <Navigate replace to="/account" />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isRegister) {
        await register({ name, phone, email, password });
      } else {
        await login({ email, password });
      }
      navigate(from?.pathname ?? "/account", { replace: true });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not complete your request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/10";

  return (
    <main className="mx-auto grid min-h-[70vh] max-w-6xl items-center gap-10 px-4 py-12 sm:px-8 md:grid-cols-2">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
          ShopSmart account
        </p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight text-ink">
          {isRegister ? "Make room for good finds." : "Welcome back."}
        </h1>
        <p className="mt-4 max-w-md leading-7 text-slate-600">
          {isRegister
            ? "Create an account to save your basket and keep track of your deliveries."
            : "Sign in to pick up where you left off and see your orders."}
        </p>
      </section>
      <form
        className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        onSubmit={(event) => void submit(event)}
      >
        <h2 className="text-xl font-bold text-ink">
          {isRegister ? "Create your account" : "Sign in"}
        </h2>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {isRegister && (
          <>
            <label className="block text-sm font-semibold text-slate-700">
              Full name
              <input
                autoComplete="name"
                className={inputClass}
                maxLength={80}
                minLength={2}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Phone (optional)
              <input
                autoComplete="tel"
                className={inputClass}
                maxLength={32}
                onChange={(event) => setPhone(event.target.value)}
                value={phone}
              />
            </label>
          </>
        )}
        <label className="block text-sm font-semibold text-slate-700">
          Email
          <input
            autoComplete="email"
            className={inputClass}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Password
          <input
            autoComplete={isRegister ? "new-password" : "current-password"}
            className={inputClass}
            maxLength={128}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        <button
          className="w-full rounded-xl bg-accent px-4 py-3 font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
          disabled={submitting}
          type="submit"
        >
          {submitting
            ? "Please wait..."
            : isRegister
              ? "Create account"
              : "Sign in"}
        </button>
        <p className="text-center text-sm text-slate-600">
          {isRegister ? "Already have an account?" : "New to ShopSmart?"}{" "}
          <Link
            className="font-bold text-accent hover:underline"
            to={isRegister ? "/login" : "/register"}
          >
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </main>
  );
}

export function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [relatedError, setRelatedError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [quantity, setQuantity] = useState("1");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setProduct(null);
    setRelatedProducts([]);
    setQuantity("1");
    setError(null);
    setRelatedError(null);
    void apiRequest<{ product: Product }>(
      `/products/${encodeURIComponent(id ?? "")}`,
      { signal: controller.signal },
    )
      .then((result) => setProduct(result.product))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load this product.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!product) return;

    const controller = new AbortController();
    const query = new URLSearchParams({
      category: product.category.slug,
      page: "1",
      limit: "5",
      sort: "newest",
    });
    setRelatedLoading(true);
    setRelatedError(null);
    void apiRequest<{ products: Product[] }>(`/products?${query.toString()}`, {
      signal: controller.signal,
    })
      .then((result) => {
        setRelatedProducts(
          result.products
            .filter((item) => item._id !== product._id)
            .slice(0, 4),
        );
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setRelatedError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load related products.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setRelatedLoading(false);
      });

    return () => controller.abort();
  }, [product?._id, product?.category.slug]);

  const quantityValue = Number(quantity);
  const validQuantity =
    Number.isInteger(quantityValue) &&
    quantityValue >= 1 &&
    quantityValue <= (product?.stockQuantity ?? 0);

  async function addProduct() {
    if (!product) return;
    if (!validQuantity) {
      setError("Choose a valid quantity within available stock.");
      return;
    }
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/products/${id}` } } });
      return;
    }
    setAdding(true);
    setError(null);
    try {
      await addItem(product._id, quantityValue);
      setNotice("Added to your cart.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not add this product.",
      );
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
        <p className="rounded-xl border border-ink/10 bg-white px-5 py-4 text-sm text-slate-500" role="status">
          Loading product...
        </p>
      </main>
    );
  }
  if (error && !product) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-8">
        <ErrorMessage>{error}</ErrorMessage>
        <Link className="mt-5 inline-block font-bold text-accent" to="/">
          Return to the catalogue
        </Link>
      </main>
    );
  }
  if (!product) return null;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link className="transition-colors hover:text-accent" to="/">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              className="transition-colors hover:text-accent"
              to={`/?category=${encodeURIComponent(product.category.slug)}#catalogue`}
            >
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="max-w-56 truncate text-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      <section className="mt-4 grid gap-5 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm md:grid-cols-2 md:items-stretch">
        <div className="relative flex aspect-[4/3] items-center justify-center bg-mint p-3 sm:p-5 md:aspect-auto md:h-[28rem] md:max-h-[65vh]">
          <img
            alt={product.name}
            className="h-full w-full object-contain"
            src={product.image}
          />
          <span
            className={`absolute left-6 top-6 rounded-full px-3 py-1.5 text-xs font-bold ${
              product.stockQuantity > 0
                ? "bg-white text-emerald-800"
                : "bg-ink text-white"
            }`}
          >
            {product.stockQuantity > 0 ? "In stock" : "Currently unavailable"}
          </span>
        </div>
        <div className="flex min-w-0 flex-col justify-center p-5 sm:p-7 lg:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
            Product details
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            {product.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-ink/10 py-4">
            <p className="font-display text-2xl font-extrabold tracking-tight text-ink">
              {money.format(product.price)}
            </p>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                product.stockQuantity > 0
                  ? "bg-mint text-emerald-800"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {product.stockQuantity > 0 ? "Available to order" : "Out of stock"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wide text-slate-500"
                htmlFor="product-quantity"
              >
                Quantity
              </label>
              <div className="mt-1.5 inline-flex h-11 items-center rounded-lg border border-ink/15 bg-white">
                <button
                  aria-label="Decrease quantity"
                  className="grid h-10 w-10 place-items-center rounded-l-lg text-lg font-semibold text-ink transition-colors hover:bg-mint disabled:cursor-not-allowed disabled:text-slate-300"
                  disabled={!product.stockQuantity || quantityValue <= 1}
                  onClick={() =>
                    setQuantity(String(Math.max(1, (quantityValue || 1) - 1)))
                  }
                  type="button"
                >
                  −
                </button>
                <input
                  aria-describedby="quantity-help"
                  className="h-10 w-12 border-x border-ink/10 bg-transparent text-center text-sm font-semibold text-ink outline-none focus:ring-2 focus:ring-inset focus:ring-accent/30"
                  disabled={product.stockQuantity < 1}
                  id="product-quantity"
                  max={Math.max(product.stockQuantity, 1)}
                  min={1}
                  onChange={(event) => setQuantity(event.target.value)}
                  step={1}
                  type="number"
                  value={quantity}
                />
                <button
                  aria-label="Increase quantity"
                  className="grid h-10 w-10 place-items-center rounded-r-lg text-lg font-semibold text-ink transition-colors hover:bg-mint disabled:cursor-not-allowed disabled:text-slate-300"
                  disabled={
                    product.stockQuantity < 1 ||
                    !Number.isInteger(quantityValue) ||
                    quantityValue >= product.stockQuantity
                  }
                  onClick={() =>
                    setQuantity(
                      String(Math.min(product.stockQuantity, (quantityValue || 0) + 1)),
                    )
                  }
                  type="button"
                >
                  +
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500" id="quantity-help">
                Choose a whole-number quantity.
              </p>
            </div>
            <button
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-accent px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-accent/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              disabled={adding || product.stockQuantity < 1 || !validQuantity}
              onClick={() => void addProduct()}
              type="button"
            >
              {adding ? "Adding..." : user ? "Add to cart" : "Sign in to add to cart"}
            </button>
          </div>
          {error && <div className="mt-4"><ErrorMessage>{error}</ErrorMessage></div>}
          {notice && (
            <p
              className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
              role="status"
            >
              {notice}
            </p>
          )}
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Secure payment is completed through Paystack hosted checkout.
          </p>
        </div>
      </section>

      {(relatedLoading || relatedError || relatedProducts.length > 0) && (
        <section aria-labelledby="related-products-title" className="mt-8">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">
              Keep exploring
            </p>
            <h2
              className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl"
              id="related-products-title"
            >
              More from {product.category.name}
            </h2>
          </div>
          {relatedLoading && (
            <p className="text-sm text-slate-500" role="status">
              Loading related products...
            </p>
          )}
          {relatedError && <ErrorMessage>{relatedError}</ErrorMessage>}
          {!relatedLoading && relatedProducts.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <Link
                  className="group overflow-hidden rounded-xl border border-ink/10 bg-white transition-colors hover:border-accent/40"
                  key={item._id}
                  to={`/products/${item._id}`}
                >
                  <div className="aspect-[4/3] overflow-hidden bg-mint">
                    <img
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      loading="lazy"
                      src={item.image}
                    />
                  </div>
                  <div className="p-3 sm:p-4">
                    <h3 className="line-clamp-2 min-h-10 text-sm font-semibold text-ink">
                      {item.name}
                    </h3>
                    <p className="mt-2 font-bold text-ink">
                      {money.format(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function OrderSummary({ order }: { order: Order }) {
  return (
    <div className="space-y-3 rounded-xl border border-ink/10 bg-paper p-4">
      <h2 className="font-bold text-ink">Order summary</h2>
      {order.items.map((item, index) => (
        <div className="flex justify-between gap-4 text-sm" key={`${item.product}-${index}`}>
          <span className="text-slate-600">
            {item.name} × {item.quantity}
          </span>
          <span className="font-semibold text-ink">
            {money.format(item.unitPrice * item.quantity)}
          </span>
        </div>
      ))}
      <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
        <span className="text-slate-600">Delivery</span>
        <span className="font-semibold text-emerald-800">
          {order.shippingFee === 0 ? "Free" : money.format(order.shippingFee)}
        </span>
      </div>
      <div className="flex justify-between border-t border-slate-100 pt-3 font-extrabold">
        <span>Total</span>
        <span>{money.format(order.total)}</span>
      </div>
    </div>
  );
}

export function CartPage() {
  const { cart, loading, error, updateItem, removeItem } = useCart();
  const [actionError, setActionError] = useState<string | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);

  async function update(productId: string, operation: () => Promise<void>) {
    setActionError(null);
    setWorkingId(productId);
    try {
      await operation();
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : "Could not update your cart.",
      );
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
      <PageTitle eyebrow="Your basket" title="Shopping cart" detail="Your basket is saved to your account." />
      {loading ? (
        <p className="py-12 text-center text-slate-500">Loading your cart...</p>
      ) : error ? (
        <ErrorMessage>{error}</ErrorMessage>
      ) : cart.items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-xl font-bold text-ink">Your cart is empty</h2>
          <p className="mt-2 text-sm text-slate-500">Find something useful in the catalogue.</p>
          <Link className="mt-5 inline-flex rounded-xl bg-accent px-5 py-3 font-bold text-white" to="/">
            Browse products
          </Link>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
          <section className="space-y-4">
            {actionError && <ErrorMessage>{actionError}</ErrorMessage>}
            {cart.items.map((item) => (
              <article
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                key={item.productId}
              >
                <img
                  alt={item.name}
                  className="h-28 w-full rounded-xl bg-slate-100 object-cover sm:w-32"
                  src={item.image}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-accent">
                    {item.category.name}
                  </p>
                  <h2 className="mt-1 font-bold text-ink">{item.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {money.format(item.price)} each · {item.stockQuantity} in stock
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="flex items-center gap-2">
                    <button
                      aria-label={`Decrease ${item.name} quantity`}
                      className="h-9 w-9 rounded-lg border border-slate-200 font-bold disabled:opacity-40"
                      disabled={workingId === item.productId || item.quantity <= 1}
                      onClick={() =>
                        void update(item.productId, () =>
                          updateItem(item.productId, item.quantity - 1),
                        )
                      }
                      type="button"
                    >
                      −
                    </button>
                    <span className="min-w-7 text-center font-semibold">{item.quantity}</span>
                    <button
                      aria-label={`Increase ${item.name} quantity`}
                      className="h-9 w-9 rounded-lg border border-slate-200 font-bold disabled:opacity-40"
                      disabled={
                        workingId === item.productId ||
                        item.quantity >= item.stockQuantity
                      }
                      onClick={() =>
                        void update(item.productId, () =>
                          updateItem(item.productId, item.quantity + 1),
                        )
                      }
                      type="button"
                    >
                      +
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-ink">
                      {money.format(item.lineTotal)}
                    </p>
                    <button
                      className="mt-1 text-xs font-semibold text-rose-700 hover:underline"
                      disabled={workingId === item.productId}
                      onClick={() =>
                        void update(item.productId, () => removeItem(item.productId))
                      }
                      type="button"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-ink">Summary</h2>
            <div className="mt-5 flex justify-between text-sm text-slate-600">
              <span>Subtotal ({cart.itemCount} items)</span>
              <span>{money.format(cart.subtotal)}</span>
            </div>
            <div className="mt-3 flex justify-between text-sm text-slate-600">
              <span>Delivery</span>
              <span className="font-semibold text-emerald-800">Free</span>
            </div>
            <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 font-extrabold">
              <span>Total</span>
              <span>{money.format(cart.subtotal)}</span>
            </div>
            <Link
              className="mt-6 inline-flex w-full justify-center rounded-xl bg-accent px-4 py-3 font-bold text-white hover:bg-emerald-800"
              to="/checkout"
            >
              Continue to checkout
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

const emptyAddress: DeliveryAddress = {
  fullName: "",
  phone: "",
  street: "",
  city: "",
  county: "",
  deliveryNotes: "",
};

function AcceptedPaymentMethods() {
  return (
    <div className="rounded-xl border border-ink/10 bg-mint/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink">Credit/Debit Card</p>
          <p className="mt-1 text-xs text-slate-500">Supported cards</p>
        </div>
        <div
          aria-label="Visa, Mastercard, and American Express"
          className="flex items-center gap-2.5"
          role="img"
        >
          <img
            alt=""
            aria-hidden="true"
            className="h-8 w-10 object-contain sm:w-12"
            src="/payment-brands/visa.svg"
          />
          <img
            alt=""
            aria-hidden="true"
            className="h-8 w-8 object-contain"
            src="/payment-brands/mastercard.svg"
          />
          <img
            alt=""
            aria-hidden="true"
            className="h-8 w-8 object-contain"
            src="/payment-brands/american-express.svg"
          />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-3">
        <img
          alt=""
          aria-hidden="true"
          className="h-5 w-auto"
          src="/payment-brands/paystack.svg"
        />
        <span className="text-xs text-slate-500">
          Secure payments powered by Paystack
        </span>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart } = useCart();
  const checkoutKey = useRef(window.crypto.randomUUID());
  const [address, setAddress] = useState<DeliveryAddress>(() => ({
    ...emptyAddress,
    fullName: user?.name ?? "",
    phone: user?.phone ?? "",
  }));
  const [order, setOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateAddress(
    key: keyof DeliveryAddress,
    value: string,
  ) {
    setAddress((current) => ({ ...current, [key]: value }));
  }

  async function startPayment(targetOrder: Order) {
    const result = await apiRequest<{
      reference: string;
      authorizationUrl: string;
    }>("/payments/initialize", {
      method: "POST",
      body: { orderId: targetOrder._id },
    });
    window.location.assign(result.authorizationUrl);
  }

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiRequest<{ order: Order }>("/orders", {
        method: "POST",
        body: { deliveryAddress: address },
        headers: { "Idempotency-Key": checkoutKey.current },
      });
      setOrder(result.order);
      await startPayment(result.order);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not start secure checkout.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function retryPayment() {
    if (!order) return;
    setSubmitting(true);
    setError(null);
    try {
      await startPayment(order);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not start secure checkout.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/10";

  if (!order && cart.items.length === 0) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-8">
        <PageTitle eyebrow="Checkout" title="Your cart is empty" />
        <Link className="font-bold text-accent" to="/">Browse the catalogue</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      <PageTitle
        eyebrow="Paystack secure checkout"
        title={order ? "Complete your payment" : "Delivery details"}
        detail="Payment details are entered only on Paystack's hosted checkout. ShopSmart confirms payment with Paystack before updating your order."
      />
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        {order ? (
          <section className="space-y-5">
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">Order</p>
              <h2 className="mt-2 font-display text-xl font-extrabold tracking-tight text-ink">{order.orderNumber}</h2>
              <p className="mt-1 text-sm text-slate-500">
                Delivery to {order.deliveryAddress.fullName}, {order.deliveryAddress.city},{" "}
                {order.deliveryAddress.county}
              </p>
              <div className="mt-3"><StatusBadge status={order.status} /></div>
            </div>
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-bold text-ink">Pay securely with Paystack</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                You will continue to Paystack's hosted checkout. Your order is
                updated only after the backend verifies the transaction. Other
                available methods appear in Paystack checkout.
              </p>
              <div className="mt-4">
                <AcceptedPaymentMethods />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  className="rounded-lg bg-accent px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
                  disabled={submitting || order.paymentStatus === "succeeded"}
                  onClick={() => void retryPayment()}
                  type="button"
                >
                  {submitting
                    ? "Connecting to Paystack..."
                    : order.paymentStatus === "pending"
                      ? "Continue to payment"
                      : "Continue to Paystack checkout"}
                </button>
                <span className="text-sm font-bold">{money.format(order.total)}</span>
                {order.paymentStatus === "succeeded" && (
                  <Link
                    className="text-sm font-bold text-accent hover:underline"
                    to={`/orders/${order._id}`}
                  >
                    View order
                  </Link>
                )}
              </div>
            </div>
          </section>
        ) : (
          <form
            className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7"
            onSubmit={(event) => void createOrder(event)}
          >
            <div className="mb-5 flex items-start gap-3 border-b border-ink/10 pb-5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-mint text-sm font-extrabold text-accent">
                1
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Delivery information
                </h2>
                <p className="mt-1 text-sm leading-5 text-slate-500">
                  Add the address for this order.
                </p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["fullName", "Full name", "text"],
                  ["phone", "Phone number", "tel"],
                  ["street", "Street address", "text"],
                  ["city", "City or town", "text"],
                  ["county", "County", "text"],
                ] as const
              ).map(([key, label, type]) => (
                <label
                  className={`block text-sm font-semibold text-slate-700 ${
                    key === "street" ? "sm:col-span-2" : ""
                  }`}
                  key={key}
                >
                  {label}
                  <input
                    className={inputClass}
                    maxLength={key === "street" ? 160 : 80}
                    onChange={(event) => updateAddress(key, event.target.value)}
                    required
                    type={type}
                    value={address[key]}
                  />
                </label>
              ))}
              <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
                Delivery notes (optional)
                <textarea
                  className={inputClass}
                  maxLength={300}
                  onChange={(event) => updateAddress("deliveryNotes", event.target.value)}
                  rows={3}
                  value={address.deliveryNotes}
                />
              </label>
            </div>
            <div className="mt-5">
              <AcceptedPaymentMethods />
            </div>
            <button
              className="mt-5 min-h-12 w-full rounded-lg bg-accent px-4 py-3 font-bold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
              disabled={submitting || cart.items.length === 0}
              type="submit"
            >
              {submitting ? "Creating order..." : "Place order"}
            </button>
          </form>
        )}
        <aside className="h-fit rounded-2xl border border-ink/10 bg-white p-5 shadow-sm lg:sticky lg:top-24">
          {order ? (
            <OrderSummary order={order} />
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold text-ink">Your order</h2>
                <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-accent">
                  {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {cart.items.map((item) => (
                  <div className="flex justify-between gap-3 text-sm" key={item.productId}>
                    <span className="text-slate-600">{item.name} × {item.quantity}</span>
                    <span className="font-semibold">{money.format(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-between border-t border-slate-100 pt-4 text-sm">
                <span className="text-slate-600">Delivery</span><span className="text-emerald-800">Free</span>
              </div>
              <div className="mt-3 flex justify-between font-extrabold">
                <span>Total</span><span>{money.format(cart.subtotal)}</span>
              </div>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}

function paymentRoute(status: PaymentStatus) {
  if (status === "succeeded") return "success";
  if (status === "failed" || status === "abandoned") return "failure";
  return "pending";
}

export function PaymentCallbackPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const reference = new URLSearchParams(location.search).get("reference");
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!reference) {
      setChecking(false);
      setError("No Paystack transaction reference was provided.");
      return;
    }

    let active = true;
    setChecking(true);
    setError(null);
    void apiRequest<PaymentVerification>("/payments/verify", {
      method: "POST",
      body: { reference },
    })
      .then((result) => {
        if (!active) return;
        const query = new URLSearchParams({
          reference,
          orderId: result.orderId,
        });
        navigate(`/payment/${paymentRoute(result.status)}?${query}`, {
          replace: true,
          state: { paymentResult: result },
        });
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not verify the payment with Paystack.",
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [navigate, reference, retry]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <PageTitle eyebrow="Paystack payment" title="Confirming your payment" />
      {checking && (
        <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700" role="status">
          Checking the transaction directly with Paystack. Please wait.
        </p>
      )}
      {error && (
        <div className="space-y-4">
          <ErrorMessage>{error}</ErrorMessage>
          {reference && (
            <button
              className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white"
              onClick={() => setRetry((value) => value + 1)}
              type="button"
            >
              Check payment again
            </button>
          )}
        </div>
      )}
    </main>
  );
}

export function PaymentResultPage({
  routeStatus,
}: {
  routeStatus: "success" | "failure" | "pending";
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const reference = new URLSearchParams(location.search).get("reference");
  const routeOrderId = new URLSearchParams(location.search).get("orderId");
  const stateResult = (
    location.state as { paymentResult?: PaymentVerification } | null
  )?.paymentResult;
  const [result, setResult] = useState<PaymentVerification | null>(
    stateResult ?? null,
  );
  const [checking, setChecking] = useState(!stateResult);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const { refresh } = useCart();

  useEffect(() => {
    if (result?.status === "succeeded") {
      void refresh();
    }
  }, [refresh, result?.status]);

  useEffect(() => {
    if (result || !reference) {
      if (!reference && !result) {
        setChecking(false);
        setError("No Paystack transaction reference was provided.");
      }
      return;
    }

    let active = true;
    setChecking(true);
    setError(null);
    void apiRequest<PaymentVerification>("/payments/verify", {
      method: "POST",
      body: { reference },
    })
      .then((verified) => {
        if (active) setResult(verified);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not verify the payment with Paystack.",
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [reference, result, retry]);

  useEffect(() => {
    if (result && routeStatus !== paymentRoute(result.status)) {
      const query = new URLSearchParams({
        reference: reference ?? "",
        orderId: result.orderId,
      });
      navigate(`/payment/${paymentRoute(result.status)}?${query}`, {
        replace: true,
        state: { paymentResult: result },
      });
    }
  }, [navigate, reference, result, routeStatus]);

  const status = result?.status;
  const title =
    status === "succeeded"
      ? "Payment confirmed"
      : status === "failed"
        ? "Payment failed"
        : status === "abandoned"
          ? "Payment cancelled"
          : "Payment is pending";
  const detail =
    status === "succeeded"
      ? "Paystack confirmed your payment and ShopSmart has updated your order."
      : status === "failed"
        ? "Paystack did not complete the payment. Your order remains available to retry."
        : status === "abandoned"
          ? "The checkout was cancelled before payment completed. Your order remains available to retry."
          : "We have not received a final confirmation. ShopSmart will not mark this order paid until Paystack confirms it.";

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <PageTitle eyebrow="Paystack payment" title={title} detail={detail} />
      {checking && (
        <p className="mb-4 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700" role="status">
          Verifying transaction with Paystack...
        </p>
      )}
      {error && <div className="mb-4"><ErrorMessage>{error}</ErrorMessage></div>}
      {result?.needsRefund && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          Paystack confirmed this payment, but the order was already settled or cancelled.
          Contact ShopSmart support to arrange a refund.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {result?.orderId && (
          <Link
            className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white"
            to={`/orders/${result.orderId}`}
          >
            View order {result.orderNumber}
          </Link>
        )}
        {(status === "pending" || error) && reference && (
          <button
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-ink"
            onClick={() => {
              setResult(null);
              setRetry((value) => value + 1);
            }}
            type="button"
          >
            Check payment again
          </button>
        )}
        <Link
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-ink"
          to="/account"
        >
          Go to your account
        </Link>
      </div>
      {routeOrderId && !result && !checking && error && (
        <p className="mt-4 text-sm text-slate-600">
          Order reference: {routeOrderId}
        </p>
      )}
    </main>
  );
}

export function AccountPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initials =
    user?.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "S";

  useEffect(() => {
    const controller = new AbortController();
    void apiRequest<{ orders: Order[] }>("/orders", { signal: controller.signal })
      .then((result) => setOrders(result.orders))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load your order history.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
      return;
    }
    if (loading) return;

    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ block: "start" });
    } else {
      window.scrollTo(0, 0);
    }
  }, [loading, location.hash]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      <PageTitle
        detail="Review your profile and keep track of your ShopSmart orders."
        eyebrow="Your account"
        title={`Hello, ${user?.name ?? "there"}`}
      />
      <div className="grid gap-5 md:grid-cols-[300px_minmax(0,1fr)] lg:gap-7">
        <section className="h-fit overflow-hidden rounded-2xl bg-ink text-white shadow-sm">
          <div className="border-b border-white/10 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-300">
              Account profile
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 font-display text-lg font-bold text-white"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-display font-bold">
                  {user?.name}
                </h2>
                <p className="mt-0.5 truncate text-xs text-white/60">
                  {user?.role === "admin" ? "Administrator" : "Customer"}
                </p>
              </div>
            </div>
          </div>
          <dl className="space-y-4 p-5 text-sm sm:p-6">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-white/50">
                Email
              </dt>
              <dd className="mt-1 break-all font-medium text-white/90">
                {user?.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-white/50">
                Phone
              </dt>
              <dd className="mt-1 font-medium text-white/90">
                {user?.phone || "Not added"}
              </dd>
            </div>
          </dl>
        </section>
        <section
          aria-labelledby="account-orders-title"
          className="scroll-mt-24 rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-6"
          id="orders"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">
                Your purchases
              </p>
              <h2
                className="mt-1 font-display text-xl font-bold text-ink"
                id="account-orders-title"
              >
                Order history
              </h2>
            </div>
            {!loading && !error && (
              <span className="rounded-full bg-mint px-3 py-1 text-xs font-bold text-accent">
                {orders.length} {orders.length === 1 ? "order" : "orders"}
              </span>
            )}
          </div>
          {loading ? (
            <p className="py-8 text-sm text-slate-500" role="status">
              Loading orders...
            </p>
          ) : error ? (
            <div className="mt-4"><ErrorMessage>{error}</ErrorMessage></div>
          ) : orders.length === 0 ? (
            <div className="py-9 text-center">
              <p className="font-semibold text-ink">No orders yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Your order history will appear here after checkout.
              </p>
              <Link
                className="mt-4 inline-flex rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-dark"
                to="/#catalogue"
              >
                Browse the catalogue
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {orders.map((order) => (
                <Link
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ink/10 px-4 py-4 transition-colors hover:border-accent/40 hover:bg-mint/30"
                  key={order._id}
                  to={`/orders/${order._id}`}
                >
                  <div>
                    <p className="font-semibold text-ink">{order.orderNumber}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.items.length} products
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <StatusBadge status={order.status} />
                    <span className="font-bold text-ink">{money.format(order.total)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [startingPayment, setStartingPayment] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(id ?? "")}`, {
      signal: controller.signal,
    })
      .then((result) => setOrder(result.order))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load the order.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  async function retryPayment() {
    if (!order) return;
    setStartingPayment(true);
    setPaymentError(null);
    try {
      const result = await apiRequest<{
        reference: string;
        authorizationUrl: string;
      }>("/payments/initialize", {
        method: "POST",
        body: { orderId: order._id },
      });
      window.location.assign(result.authorizationUrl);
    } catch (requestError) {
      setPaymentError(
        requestError instanceof Error
          ? requestError.message
          : "Could not start secure checkout.",
      );
    } finally {
      setStartingPayment(false);
    }
  }

  if (loading) return <p className="py-20 text-center text-slate-500">Loading order...</p>;
  if (error) {
    return <main className="mx-auto max-w-4xl px-4 py-12"><ErrorMessage>{error}</ErrorMessage></main>;
  }
  if (!order) return null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <Link className="text-sm font-bold text-accent hover:underline" to="/account">← Account and orders</Link>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <PageTitle eyebrow="Order details" title={order.orderNumber} detail={new Date(order.createdAt).toLocaleString()} />
        <StatusBadge status={order.status} />
      </div>
      {order.paymentStatus !== "succeeded" && order.status !== "cancelled" && (
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-ink">Complete payment with Paystack</h2>
          <p className="mt-1 text-sm text-slate-600">
            ShopSmart verifies your payment directly with Paystack before confirming this order.
          </p>
          <div className="mt-4">
            <AcceptedPaymentMethods />
          </div>
          {paymentError && <div className="mt-3"><ErrorMessage>{paymentError}</ErrorMessage></div>}
          <button
            className="mt-4 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
            disabled={startingPayment}
            onClick={() => void retryPayment()}
            type="button"
          >
            {startingPayment ? "Connecting to Paystack..." : "Continue to Paystack checkout"}
          </button>
        </section>
      )}
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <section className="space-y-3">
          {order.items.map((item, index) => (
            <article className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4" key={`${item.product}-${index}`}>
              <img alt={item.name} className="h-20 w-20 rounded-xl object-cover" src={item.image} />
              <div className="flex-1">
                <h2 className="font-bold text-ink">{item.name}</h2>
                <p className="mt-1 text-sm text-slate-500">Quantity: {item.quantity}</p>
              </div>
              <p className="font-bold">{money.format(item.unitPrice * item.quantity)}</p>
            </article>
          ))}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-bold">Delivery address</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {order.deliveryAddress.fullName}<br />
              {order.deliveryAddress.street}<br />
              {order.deliveryAddress.city}, {order.deliveryAddress.county}<br />
              {order.deliveryAddress.phone}
            </p>
            {order.deliveryAddress.deliveryNotes && (
              <p className="mt-2 text-sm text-slate-500">{order.deliveryAddress.deliveryNotes}</p>
            )}
          </section>
        </section>
        <OrderSummary order={order} />
      </div>
    </main>
  );
}

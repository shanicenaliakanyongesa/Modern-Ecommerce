import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import type { Category } from "../types";

const categoryOrder = [
  "food-pantry",
  "beauty-care",
  "home-living",
  "electronics",
] as const;

export function StoreFooter() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void apiRequest<{ categories: Category[] }>("/categories", {
      signal: controller.signal,
    })
      .then((result) => {
        setCategories(result.categories);
        setCategoryError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCategories(false);
      });

    return () => controller.abort();
  }, []);

  const footerCategories = categoryOrder
    .map((slug) => categories.find((category) => category.slug === slug))
    .filter((category): category is Category => category !== undefined);

  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-12">
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <section aria-labelledby="footer-about">
            <Link
              aria-label="ShopSmart home"
              className="inline-flex items-center gap-2.5"
              to="/"
            >
              <span
                aria-hidden="true"
                className="grid h-9 w-9 place-items-center rounded-sm bg-accent font-display text-sm font-extrabold text-white"
              >
                S
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight">
                Shop<span className="text-teal-300">Smart</span>
              </span>
            </Link>
            <h2 className="sr-only" id="footer-about">
              About ShopSmart
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/70">
              Thoughtful finds, delivered across Kenya. Discover quality
              everyday essentials, carefully selected to make shopping simpler.
            </p>
          </section>

          <section aria-labelledby="footer-shop">
            <h2
              className="font-display text-sm font-bold tracking-wide text-white"
              id="footer-shop"
            >
              Shop
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  className="text-white/70 transition-colors hover:text-teal-300"
                  href="/#catalogue"
                >
                  Shop All Products
                </a>
              </li>
              {loadingCategories && (
                <li className="text-xs text-white/50" role="status">
                  Loading categories...
                </li>
              )}
              {categoryError && (
                <li className="text-xs text-amber-200" role="alert">
                  Category links are temporarily unavailable.
                </li>
              )}
              {footerCategories.map((category) => (
                <li key={category._id}>
                  <a
                    className="text-white/70 transition-colors hover:text-teal-300"
                    href={`/?category=${encodeURIComponent(category.slug)}#catalogue`}
                  >
                    {category.name}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="footer-support">
            <h2
              className="font-display text-sm font-bold tracking-wide text-white"
              id="footer-support"
            >
              Customer support
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link
                  className="text-white/70 transition-colors hover:text-teal-300"
                  to="/account"
                >
                  My Account
                </Link>
              </li>
              <li>
                <Link
                  className="text-white/70 transition-colors hover:text-teal-300"
                  to="/account#orders"
                >
                  My Orders
                </Link>
              </li>
              <li>
                <a
                  className="text-white/70 transition-colors hover:text-teal-300"
                  href="https://wa.me/254728961062?text=Hello%20ShopSmart%2C%20I%20have%20an%20inquiry.%20Could%20you%20please%20assist%20me%3F"
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </section>

          <section aria-labelledby="footer-contact" id="contact">
            <h2
              className="font-display text-sm font-bold tracking-wide text-white"
              id="footer-contact"
            >
              Contact Us
            </h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-white/50">
                  Email
                </dt>
                <dd className="mt-1">
                  <a
                    className="break-all text-white/80 transition-colors hover:text-teal-300"
                    href="mailto:shanicenyongesa@gmail.com"
                  >
                    shanicenyongesa@gmail.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-white/50">
                  Phone / WhatsApp
                </dt>
                <dd className="mt-1">
                  <a
                    className="text-white/80 transition-colors hover:text-teal-300"
                    href="tel:+254728961062"
                  >
                    +254 728 961 062
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-white/50">
                  Location
                </dt>
                <dd className="mt-1 text-white/80">Kenya</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="mt-10 flex flex-col gap-5 border-t border-white/10 pt-5 text-xs text-white/60 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} ShopSmart. All rights reserved.</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <span className="sr-only">Accepted cards</span>
            <div
              aria-label="Visa, Mastercard, and American Express"
              className="flex w-fit items-center gap-3 rounded-md bg-white px-3 py-1.5"
              role="img"
            >
              <img
                alt=""
                aria-hidden="true"
                className="h-5 w-9 object-contain"
                src="/payment-brands/visa.svg"
              />
              <img
                alt=""
                aria-hidden="true"
                className="h-5 w-5 object-contain"
                src="/payment-brands/mastercard.svg"
              />
              <img
                alt=""
                aria-hidden="true"
                className="h-5 w-5 object-contain"
                src="/payment-brands/american-express.svg"
              />
            </div>
            <div className="flex items-center gap-2">
              <img
                alt=""
                aria-hidden="true"
                className="h-5 w-auto rounded-sm bg-white px-1"
                src="/payment-brands/paystack.svg"
              />
              <span>Secure payments powered by Paystack</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

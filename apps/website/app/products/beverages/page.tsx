
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Plus,
  Minus,
  X,
  PackageCheck,
  RefreshCw,
  ChevronDown,
  Droplets,
  Sparkles,
} from "lucide-react";

type ProductRecord = {
  source_id?: string;
  publishing_record_id?: string;
  content_snapshot?: {
    id?: string;
    name?: string;
    title?: string;
    sku?: string;
    brand?: string;
    uom?: string;
    packSize?: string;
    size?: string;
    categoryName?: string;
    sellingPrice?: string | number;
    basePrice?: string | number;
    imageUrl?: string;
    description?: string;
  };
};

type Product = {
  id: string;
  name: string;
  sku: string;
  brand: string;
  category: string;
  pack: string;
  price: number;
  image?: string;
  description: string;
};

type ApiResponse = {
  success: boolean;
  data?: {
    products?: ProductRecord[];
  };
};

function mapProduct(record: ProductRecord): Product | null {
  const item = record.content_snapshot;
  if (!item) return null;

  const name = item.name || item.title || item.sku;
  if (!name) return null;

  const rawPrice = item.sellingPrice ?? item.basePrice ?? 0;
  const price = Number(rawPrice);

  return {
    id: record.source_id || item.id || record.publishing_record_id || name,
    name,
    sku: item.sku || "",
    brand: item.brand || "Jaipuria Beverages",
    category: item.categoryName || "Other",
    pack: item.packSize || item.size || item.uom || "Standard pack",
    price: Number.isFinite(price) ? price : 0,
    image: item.imageUrl || undefined,
    description: item.description || "Discover this product from our beverage collection.",
  };
}

export default function BeveragesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/storefront/fortuna/home", {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Unable to load products (${response.status})`);
        }

        const result = (await response.json()) as ApiResponse;

        if (!result.success || !result.data) {
          throw new Error("Storefront products are unavailable.");
        }

        const mapped = (result.data.products || [])
          .map(mapProduct)
          .filter((product): product is Product => product !== null);

        setProducts(mapped);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadProducts();
    return () => controller.abort();
  }, []);

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(products.map((product) => product.category).filter(Boolean))
      ),
    ],
    [products]
  );

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch =
        `${product.name} ${product.brand} ${product.sku} ${product.category}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });

    if (sort === "low") filtered.sort((a, b) => a.price - b.price);
    if (sort === "high") filtered.sort((a, b) => b.price - a.price);
    if (sort === "az") filtered.sort((a, b) => a.name.localeCompare(b.name));

    return filtered;
  }, [products, category, search, sort]);

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartTotal = products.reduce(
    (total, product) => total + product.price * (cart[product.id] || 0),
    0
  );

  function updateCart(productId: string, change: number) {
    setCart((current) => {
      const next = (current[productId] || 0) + change;
      const updated = { ...current };

      if (next <= 0) delete updated[productId];
      else updated[productId] = next;

      return updated;
    });
  }

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

  return (
    <main className="beverages-page">
      {/* Storefront Header */}
      <header className="bev-header">
        <a href="/" className="bev-brand">
          <span className="bev-brand-name">JAIPURIA</span>
          <span className="bev-brand-subtitle">BEVERAGES</span>
        </a>

        <nav className="bev-nav">
          <a href="/">Home</a>
          <a href="/products/beverages" className="active">Beverages</a>
          <a href="/#offers">Offers</a>
        </nav>

        <div className="bev-header-actions">
          <button
            className="bev-cart-button"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={19} />
            <span>Cart</span>
            <b>{cartCount}</b>
          </button>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bev-hero">
        <div className="bev-hero-content">
          <span className="bev-eyebrow">
            <Sparkles size={14} /> THE BEVERAGE COLLECTION
          </span>

          <h1>
            Refresh your
            <br />
            <em>every moment.</em>
          </h1>

          <p>
            Discover refreshing choices, explore our beverage collection
            and find something perfect for every occasion.
          </p>

          <a href="#catalogue" className="bev-hero-link">
            Explore collection <ArrowRight size={18} />
          </a>
        </div>

        <div className="bev-hero-art">
          <div className="bev-art-circle">
            <Droplets size={90} strokeWidth={1} />
          </div>
          <span>FRESHNESS</span>
          <strong>BEGINS HERE.</strong>
        </div>
      </section>

      {/* Benefits */}
      <section className="bev-benefits">
        <div>
          <PackageCheck />
          <span>
            <strong>Our product collection</strong>
            <small>Explore available products</small>
          </span>
        </div>

        <div>
          <ShoppingBag />
          <span>
            <strong>Easy selection</strong>
            <small>Build your shopping list</small>
          </span>
        </div>

        <div>
          <RefreshCw />
          <span>
            <strong>Latest catalogue</strong>
            <small>Published product updates</small>
          </span>
        </div>
      </section>

      {/* Product Catalogue */}
      <section className="bev-catalogue" id="catalogue">
        <div className="bev-section-heading">
          <div>
            <span className="bev-eyebrow dark">EXPLORE OUR RANGE</span>
            <h2>Our <em>beverages.</em></h2>
            <p>Find the products you love.</p>
          </div>

          <div className="bev-product-count">
            <strong>{visibleProducts.length}</strong>
            <span>PRODUCTS</span>
          </div>
        </div>

        {/* Filters */}
        <div className="bev-toolbar">
          <div className="bev-categories">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "selected" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="bev-controls">
            <label className="bev-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
              />

              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </label>

            <label className="bev-sort">
              <SlidersHorizontal size={16} />
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
                <option value="az">Name: A to Z</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
        </div>

        {/* Product Results */}
        {loading ? (
          <div className="bev-status">
            <RefreshCw className="bev-spinner" />
            <h3>Loading beverages...</h3>
            <p>Fetching the latest published product collection.</p>
          </div>
        ) : error ? (
          <div className="bev-status">
            <h3>Unable to load products</h3>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Try again</button>
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="bev-status">
            <ShoppingBag size={36} />
            <h3>No products found</h3>
            <p>Try another search or category.</p>
          </div>
        ) : (
          <div className="bev-grid">
            {visibleProducts.map((product) => {
              const quantity = cart[product.id] || 0;

              return (
                <article className="bev-card" key={product.id}>
                  <div className="bev-image-wrap">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="bev-product-image"
                      />
                    ) : (
                      <div className="bev-image-placeholder">
                        <ShoppingBag size={42} />
                        <span>{product.brand}</span>
                      </div>
                    )}

                    <span className="bev-category-tag">{product.category}</span>
                  </div>

                  <div className="bev-card-body">
                    <span className="bev-brand-label">{product.brand}</span>

                    <h3>{product.name}</h3>

                    <p className="bev-pack">{product.pack}</p>

                    <p className="bev-description">{product.description}</p>

                    <div className="bev-card-footer">
                      <div className="bev-price">
                        <small>PRICE</small>
                        <strong>{formatPrice(product.price)}</strong>
                      </div>

                      {quantity === 0 ? (
                        <button
                          className="bev-add-button"
                          onClick={() => updateCart(product.id, 1)}
                        >
                          <Plus size={17} /> Add
                        </button>
                      ) : (
                        <div className="bev-quantity">
                          <button onClick={() => updateCart(product.id, -1)}>
                            <Minus size={15} />
                          </button>
                          <strong>{quantity}</strong>
                          <button onClick={() => updateCart(product.id, 1)}>
                            <Plus size={15} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Banner */}
      <section className="bev-bottom-banner">
        <div>
          <span className="bev-eyebrow">DISCOVER MORE</span>
          <h2>Good choices. Great moments.</h2>
          <p>Explore our complete beverage collection.</p>
        </div>

        <a href="/">Back to home <ArrowRight size={17} /></a>
      </section>

      {/* Footer */}
      <footer className="bev-footer">
        <div>
          <strong>JAIPURIA BEVERAGES</strong>
          <span>Discover your favourites.</span>
        </div>

        <span>Powered by Fortuna Global Supply Chain Systems</span>

        <a href="/">Return to home ↑</a>
      </footer>

      {/* Cart Drawer */}
      {cartOpen && (
        <div
          className="bev-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <aside className="bev-cart-drawer">
            <div className="bev-drawer-heading">
              <div>
                <span className="bev-eyebrow dark">YOUR SELECTION</span>
                <h2>Shopping cart ({cartCount})</h2>
              </div>

              <button onClick={() => setCartOpen(false)} aria-label="Close cart">
                <X />
              </button>
            </div>

            {cartCount === 0 ? (
              <div className="bev-empty-cart">
                <ShoppingBag size={35} />
                <h3>Your cart is empty</h3>
                <p>Add your favourite beverages to get started.</p>
              </div>
            ) : (
              <>
                <div className="bev-cart-lines">
                  {products
                    .filter((product) => cart[product.id])
                    .map((product) => (
                      <div className="bev-cart-line" key={product.id}>
                        <div>
                          <strong>{product.name}</strong>
                          <small>{formatPrice(product.price)} each</small>
                        </div>

                        <div className="bev-quantity">
                          <button onClick={() => updateCart(product.id, -1)}>
                            <Minus size={14} />
                          </button>
                          <strong>{cart[product.id]}</strong>
                          <button onClick={() => updateCart(product.id, 1)}>
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>

                <div className="bev-cart-total">
                  <span>Subtotal</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>

                <p className="bev-demo-note">
                  Demo shopping cart. Checkout and payment are not connected yet.
                </p>
              </>
            )}

            <button className="bev-continue" onClick={() => setCartOpen(false)}>
              Continue browsing <ArrowRight size={17} />
            </button>
          </aside>
        </div>
      )}

      {/* Page Styles */}
      <style jsx global>{`
        .beverages-page {
          min-height: 100vh;
          background: #f7f8fa;
          color: #142f49;
          font-family: Arial, Helvetica, sans-serif;
        }

        .beverages-page * {
          box-sizing: border-box;
        }

        .bev-header {
          min-height: 78px;
          padding: 0 6%;
          background: #fff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          border-bottom: 1px solid #edf0f3;
          position: sticky;
          top: 0;
          z-index: 30;
        }

        .bev-brand {
          text-decoration: none;
          display: flex;
          flex-direction: column;
          line-height: 1.1;
        }

        .bev-brand-name {
          color: #075b91;
          font-size: 22px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }

        .bev-brand-subtitle {
          color: #c8102e;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
          margin-top: 5px;
        }

        .bev-nav {
          display: flex;
          align-items: center;
          gap: 34px;
        }

        .bev-nav a {
          color: #58697a;
          text-decoration: none;
          font-size: 14px;
          font-weight: 700;
          transition: color .2s;
        }

        .bev-nav a:hover,
        .bev-nav a.active {
          color: #0876ad;
        }

        .bev-cart-button {
          border: 0;
          background: #092f50;
          color: white;
          padding: 12px 17px;
          border-radius: 30px;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          font-weight: 700;
        }

        .bev-cart-button b {
          background: white;
          color: #092f50;
          border-radius: 50%;
          min-width: 23px;
          height: 23px;
          display: grid;
          place-items: center;
        }

        .bev-hero {
          min-height: 400px;
          padding: 65px 9%;
          background: linear-gradient(115deg, #062c50, #075b91 68%, #0879a9);
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
          overflow: hidden;
          position: relative;
        }

        .bev-hero-content {
          max-width: 620px;
          position: relative;
          z-index: 1;
        }

        .bev-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
          color: #a9e2ff;
        }

        .bev-eyebrow.dark {
          color: #0876ad;
        }

        .bev-hero h1 {
          font-size: clamp(43px, 5.5vw, 70px);
          line-height: 1.06;
          letter-spacing: -2.5px;
          margin: 22px 0;
        }

        .bev-hero h1 em {
          color: #a4e3ff;
          font-style: normal;
        }

        .bev-hero p {
          max-width: 470px;
          color: #d8eaf7;
          font-size: 16px;
          line-height: 1.8;
        }

        .bev-hero-link {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          margin-top: 22px;
          padding: 15px 21px;
          background: white;
          color: #07578b;
          border-radius: 7px;
          font-weight: 800;
          text-decoration: none;
          transition: transform .2s;
        }

        .bev-hero-link:hover {
          transform: translateY(-3px);
        }

        .bev-hero-art {
          width: 330px;
          height: 330px;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,.2);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: rgba(255,255,255,.45);
          position: relative;
          z-index: 1;
          flex-shrink: 0;
        }

        .bev-art-circle {
          width: 145px;
          height: 145px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: rgba(255,255,255,.1);
          color: #b7e8ff;
        }

        .bev-hero-art span {
          font-size: 12px;
          letter-spacing: 4px;
          font-weight: 800;
        }

        .bev-hero-art strong {
          font-size: 20px;
          letter-spacing: 2px;
          color: white;
        }

        .bev-benefits {
          background: white;
          padding: 25px 8%;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          border-bottom: 1px solid #edf0f4;
        }

        .bev-benefits > div {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 13px;
        }

        .bev-benefits svg {
          color: #0876ad;
          width: 24px;
          height: 24px;
        }

        .bev-benefits strong,
        .bev-benefits small {
          display: block;
        }

        .bev-benefits strong {
          font-size: 13px;
        }

        .bev-benefits small {
          color: #8793a0;
          font-size: 11px;
          margin-top: 5px;
        }

        .bev-catalogue {
          padding: 70px 7% 85px;
        }

        .bev-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: end;
          margin-bottom: 32px;
        }

        .bev-section-heading h2 {
          font-size: 42px;
          letter-spacing: -1.5px;
          margin: 12px 0 7px;
        }

        .bev-section-heading h2 em {
          color: #0876ad;
          font-style: normal;
        }

        .bev-section-heading p {
          color: #84909c;
          margin: 0;
        }

        .bev-product-count {
          text-align: right;
        }

        .bev-product-count strong {
          display: block;
          font-size: 30px;
        }

        .bev-product-count span {
          font-size: 10px;
          color: #8593a0;
          letter-spacing: 1.5px;
        }

        .bev-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
          margin-bottom: 30px;
        }

        .bev-categories {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .bev-categories button {
          padding: 10px 16px;
          border: 1px solid #e0e7ee;
          background: white;
          color: #637283;
          border-radius: 22px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
        }

        .bev-categories button.selected {
          background: #075b91;
          color: white;
          border-color: #075b91;
        }

        .bev-controls {
          display: flex;
          gap: 10px;
        }

        .bev-search,
        .bev-sort {
          min-height: 43px;
          display: flex;
          align-items: center;
          gap: 8px;
          background: white;
          border: 1px solid #e2e8ef;
          border-radius: 7px;
          padding: 0 12px;
          color: #82909d;
        }

        .bev-search input {
          width: 175px;
          border: 0;
          outline: 0;
          font-size: 12px;
          background: transparent;
          color: #17354f;
        }

        .bev-search button {
          border: 0;
          background: none;
          cursor: pointer;
        }

        .bev-sort select {
          border: 0;
          outline: 0;
          background: transparent;
          color: #536577;
          font-size: 12px;
          cursor: pointer;
        }

        .bev-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 25px;
        }

        .bev-card {
          background: white;
          border: 1px solid #e9edf2;
          border-radius: 13px;
          overflow: hidden;
          transition: transform .22s ease, box-shadow .22s ease;
        }

        .bev-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 15px 35px rgba(18,53,82,.10);
        }

        .bev-image-wrap {
          height: 230px;
          background: linear-gradient(180deg, #f8fafc 0%, #eef3f7 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          padding: 18px 24px;
        }

        .bev-product-image {
          display: block;
          width: auto;
          height: auto;
          max-width: 78%;
          max-height: 185px;
          object-fit: contain;
          padding: 0;
          transition: transform .3s ease;
        }

        .bev-card:hover .bev-product-image {
          transform: scale(1.05);
        }

        .bev-image-placeholder {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          color: #9aa9b7;
          font-size: 11px;
          font-weight: 800;
        }

        .bev-category-tag {
          position: absolute;
          top: 13px;
          left: 13px;
          background: white;
          color: #0876ad;
          border-radius: 5px;
          padding: 7px 10px;
          font-size: 10px;
          font-weight: 800;
          box-shadow: 0 2px 8px rgba(0,0,0,.05);
        }

        .bev-card-body {
          padding: 19px;
        }

        .bev-brand-label {
          color: #0876ad;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .bev-card-body h3 {
          font-size: 18px;
          margin: 9px 0 5px;
          color: #19364f;
        }

        .bev-pack {
          color: #778797;
          font-size: 12px;
          margin: 0;
        }

        .bev-description {
          color: #98a2ad;
          font-size: 11px;
          line-height: 1.5;
          min-height: 34px;
          margin: 12px 0;
        }

        .bev-card-footer {
          display: flex;
          align-items: end;
          justify-content: space-between;
          border-top: 1px solid #edf0f3;
          padding-top: 15px;
          gap: 8px;
        }

        .bev-price small {
          display: block;
          color: #99a4af;
          font-size: 9px;
          letter-spacing: .7px;
        }

        .bev-price strong {
          display: block;
          font-size: 21px;
          margin-top: 4px;
          color: #102f4c;
        }

        .bev-add-button {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #075b91;
          color: white;
          border: 0;
          border-radius: 6px;
          padding: 11px 15px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .bev-quantity {
          display: flex;
          align-items: center;
          gap: 13px;
          background: #edf5fa;
          padding: 5px 8px;
          border-radius: 7px;
        }

        .bev-quantity button {
          border: 0;
          background: white;
          color: #075b91;
          border-radius: 5px;
          width: 27px;
          height: 27px;
          display: grid;
          place-items: center;
          cursor: pointer;
        }

        .bev-quantity strong {
          font-size: 13px;
        }

        .bev-status {
          text-align: center;
          padding: 70px 20px;
          background: white;
          border-radius: 12px;
          color: #637283;
        }

        .bev-status h3 {
          color: #17354f;
        }

        .bev-status button {
          padding: 11px 18px;
          border: 0;
          border-radius: 6px;
          background: #075b91;
          color: white;
          cursor: pointer;
        }

        .bev-spinner {
          animation: bev-spin 1s linear infinite;
        }

        @keyframes bev-spin {
          to { transform: rotate(360deg); }
        }

        .bev-bottom-banner {
          margin: 0 7% 65px;
          padding: 36px 42px;
          background: #e8f4fb;
          border-radius: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .bev-bottom-banner h2 {
          margin: 10px 0;
          font-size: 26px;
        }

        .bev-bottom-banner p {
          color: #738697;
          margin: 0;
          font-size: 13px;
        }

        .bev-bottom-banner a {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #075b91;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
        }

        .bev-footer {
          background: #092f50;
          color: white;
          padding: 25px 7%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          font-size: 11px;
        }

        .bev-footer strong,
        .bev-footer span {
          display: block;
        }

        .bev-footer > div span,
        .bev-footer > span {
          color: #b7c8d7;
          margin-top: 5px;
        }

        .bev-footer a {
          color: white;
          text-decoration: none;
        }

        .bev-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(5,22,39,.55);
          display: flex;
          justify-content: flex-end;
        }

        .bev-cart-drawer {
          width: min(440px, 100%);
          height: 100%;
          background: white;
          padding: 28px;
          display: flex;
          flex-direction: column;
          box-shadow: -10px 0 40px rgba(0,0,0,.12);
        }

        .bev-drawer-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #e9edf2;
          padding-bottom: 20px;
        }

        .bev-drawer-heading h2 {
          font-size: 22px;
          margin: 8px 0 0;
        }

        .bev-drawer-heading button {
          border: 0;
          background: #f1f4f7;
          border-radius: 50%;
          width: 38px;
          height: 38px;
          cursor: pointer;
        }

        .bev-empty-cart {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          color: #83909e;
        }

        .bev-empty-cart h3 {
          color: #183750;
        }

        .bev-empty-cart p {
          font-size: 13px;
        }

        .bev-cart-lines {
          overflow-y: auto;
          flex: 1;
        }

        .bev-cart-line {
          padding: 18px 0;
          border-bottom: 1px solid #edf0f3;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .bev-cart-line strong,
        .bev-cart-line small {
          display: block;
        }

        .bev-cart-line strong {
          font-size: 13px;
        }

        .bev-cart-line small {
          font-size: 11px;
          color: #8793a0;
          margin-top: 5px;
        }

        .bev-cart-total {
          border-top: 1px solid #e9edf2;
          padding: 20px 0;
          display: flex;
          justify-content: space-between;
          font-size: 17px;
        }

        .bev-demo-note {
          font-size: 11px;
          color: #8b98a5;
          line-height: 1.5;
        }

        .bev-continue {
          border: 0;
          border-radius: 7px;
          padding: 15px;
          background: #075b91;
          color: white;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        @media (max-width: 900px) {
          .bev-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .bev-hero-art {
            width: 230px;
            height: 230px;
          }
        }

        @media (max-width: 600px) {
          .bev-header {
            padding: 0 4%;
            min-height: 70px;
          }

          .bev-brand-name {
            font-size: 17px;
          }

          .bev-nav {
            display: none;
          }

          .bev-cart-button {
            padding: 10px;
            font-size: 11px;
          }

          .bev-hero {
            min-height: 350px;
            padding: 48px 7%;
          }

          .bev-hero h1 {
            font-size: 45px;
          }

          .bev-hero-art {
            display: none;
          }

          .bev-benefits {
            grid-template-columns: 1fr;
            padding: 22px 8%;
          }

          .bev-benefits > div {
            justify-content: flex-start;
          }

          .bev-catalogue {
            padding: 48px 5%;
          }

          .bev-section-heading h2 {
            font-size: 34px;
          }

          .bev-toolbar {
            align-items: stretch;
          }

          .bev-controls {
            width: 100%;
            flex-direction: column;
          }

          .bev-search input {
            flex: 1;
            width: 100%;
          }

          .bev-sort {
            justify-content: flex-start;
          }

          .bev-grid {
            grid-template-columns: 1fr;
            gap: 17px;
          }

          .bev-image-wrap {
            height: 205px;
            padding: 14px;
          }

          .bev-product-image {
            max-width: 76%;
            max-height: 165px;
          }

          .bev-bottom-banner {
            margin: 0 5% 40px;
            padding: 25px;
            flex-direction: column;
            align-items: flex-start;
          }

          .bev-footer {
            flex-direction: column;
            text-align: center;
          }
        }
      `}</style>
    </main>
  );
}

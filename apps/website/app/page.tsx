
"use client";

import "./styles.css";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShoppingBag,
  Percent,
  IndianRupee,
  Gift,
  Package,
  Menu,
  X,
  Plus,
  Minus,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Truck,
  ShieldCheck,
  Sparkles,
  Tag,
  Droplets,
  Heart,
  Check,
  SlidersHorizontal,
} from "lucide-react";

type Product = {
  id: string | number;
  name: string;
  pack: string;
  category: string;
  price: number;
  oldPrice?: number;
  color: string;
  accent: string;
  tag?: string;
  description: string;
  image?: string;
};

type CartLine = {
  product: Product;
  qty: number;
};

// const fallbackProducts: Product[] = [
//   {
//     id: 1,
//     name: "Pepsi",
//     pack: "500 ml Bottle",
//     category: "Cola",
//     price: 35,
//     color: "#0877b9",
//     accent: "#c5efff",
//     tag: "Bestseller",
//     description: "The bold, refreshing cola you know and love.",
//     image: "/products/pepsi-500ml.png",
//   },
//   {
//     id: 2,
//     name: "Pepsi",
//     pack: "330 ml Can",
//     category: "Cola",
//     price: 35,
//     color: "#073b73",
//     accent: "#8ccfff",
//     description: "Big refreshment in a crisp, chilled can.",
//     image: "/products/pepsi-330ml.png",
//   },
//   {
//     id: 3,
//     name: "Mountain Dew",
//     pack: "750 ml Bottle",
//     category: "Citrus",
//     price: 45,
//     oldPrice: 50,
//     color: "#71b928",
//     accent: "#e2ff9b",
//     tag: "Save ₹5",
//     description: "A bold citrus hit for your adventurous side.",
//     image: "/products/mountain-dew-750ml.png",
//   },
//   {
//     id: 4,
//     name: "7UP",
//     pack: "250 ml Can",
//     category: "Lemon-lime",
//     price: 25,
//     color: "#10a875",
//     accent: "#a7f3d0",
//     description: "A crisp lemon-lime refreshment.",
//     image: "/products/7up-250ml.png",
//   },
//   {
//     id: 5,
//     name: "Mirinda",
//     pack: "500 ml Bottle",
//     category: "Orange",
//     price: 35,
//     color: "#f28b18",
//     accent: "#ffe0a3",
//     tag: "Popular",
//     description: "Bright orange flavour. Full-on fun.",
//     image: "/products/mirinda-500ml.png",
//   },
//   {
//     id: 6,
//     name: "Aquafina",
//     pack: "1 L Bottle",
//     category: "Water",
//     price: 20,
//     color: "#20b8cf",
//     accent: "#c4f7ff",
//     description: "Pure refreshment for every day.",
//     image: "/products/aquafina-1l.png",
//   },
// ];

type StorefrontProductRecord = {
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

type StorefrontBannerRecord = {
  source_id?: string;
  publishing_record_id?: string;
  content_snapshot?: {
    id?: string;
    title?: string;
    description?: string;
    desktopMediaUrl?: string;
    mobileMediaUrl?: string;
    desktopImageUrl?: string;
    mobileImageUrl?: string;
    altText?: string;
    placement?: string;
    targetUrl?: string;
    ctaLabel?: string;
    sortOrder?: number;
    startAt?: string | null;
    endAt?: string | null;
  };
};

type StorefrontPromotionRecord = {
  source_id?: string;
  publishing_record_id?: string;
  content_snapshot?: {
    id?: string;
    name?: string;
    description?: string;
    promotionType?: string;
    discountValue?: number | string;
    maxDiscount?: number | string;
    minOrderValue?: number | string;
    buyQuantity?: number | string;
    getQuantity?: number | string;
    startDate?: string | null;
    endDate?: string | null;
    sourceStatus?: string;
    priority?: number;
    products?: { id: string; name: string; sku?: string }[];
  };
};

type StorefrontWebsitePageRecord = {
  publishing_record_id?: string;
  source_id?: string;
  title?: string;
  content_snapshot?: {
    id?: string;
    title?: string;
    slug?: string;
  };
};

type StorefrontWebsiteMenu = {
  menu_id: string;
  parent_menu_id?: string | null;
  menu_label: string;
  menu_key: string;
  route_path: string;
  menu_level: number;
  sort_order: number;
};


type StorefrontHomeResponse = {
  success: boolean;
  data?: {
    products?: StorefrontProductRecord[];
    banners?: StorefrontBannerRecord[];
    promotions?: StorefrontPromotionRecord[];
    websiteContent?: StorefrontWebsitePageRecord[];
    websiteMenus?: StorefrontWebsiteMenu[];
  };
};

type Banner = {
  id: string;
  image: string;
  alt: string;
  title: string;
  targetUrl?: string;
  placement?: string;
};

type Promotion = {
  id: string;
  title: string;
  description: string;
  offerLabel: string;
  priority: number;
  promotionType?: string;
};

function mapStorefrontProduct(record: StorefrontProductRecord): Product | null {
  const snapshot = record.content_snapshot;

  if (!snapshot) return null;

  const numericPrice = Number(snapshot.sellingPrice ?? snapshot.basePrice ?? 0);
  const productName = snapshot.name || snapshot.title || snapshot.sku || "Product";
  const categoryName = snapshot.categoryName || "Other";

  return {
    id: record.source_id || snapshot.id || record.publishing_record_id || productName,
    name: productName,
    pack: snapshot.packSize || snapshot.size || snapshot.uom || "Standard pack",
    category: categoryName,
    price: Number.isFinite(numericPrice) ? numericPrice : 0,
    color: "#10a875",
    accent: "#a7f3d0",
    description: snapshot.description || productName,
    image: snapshot.imageUrl || undefined,
  };
}

function mapStorefrontBanner(
  record: StorefrontBannerRecord
): Banner | null {
  const snapshot = record.content_snapshot;
  if (!snapshot) return null;

  const image =
    snapshot.desktopMediaUrl ||
    snapshot.desktopImageUrl ||
    snapshot.mobileMediaUrl ||
    snapshot.mobileImageUrl;

  if (!image) return null;

  const now = Date.now();
  const start = snapshot.startAt ? new Date(snapshot.startAt).getTime() : null;
  const end = snapshot.endAt ? new Date(snapshot.endAt).getTime() : null;

  if (start !== null && (!Number.isFinite(start) || now < start)) return null;
  if (end !== null && (!Number.isFinite(end) || now > end)) return null;

  return {
    id: record.source_id || record.publishing_record_id || image,
    image,
    alt: snapshot.altText || snapshot.title || "Storefront banner",
    title: snapshot.title || "Discover our latest collection",
    targetUrl: snapshot.targetUrl || undefined,
    placement: snapshot.placement,
  };
}

function mapStorefrontPromotion(
  record: StorefrontPromotionRecord
): Promotion | null {
  const snapshot = record.content_snapshot;
  if (!snapshot || snapshot.sourceStatus?.toLowerCase() !== "active") {
    return null;
  }

  const now = Date.now();
  const start = snapshot.startDate ? new Date(snapshot.startDate).getTime() : null;
  const end = snapshot.endDate ? new Date(snapshot.endDate).getTime() : null;

  if (start !== null && (!Number.isFinite(start) || now < start)) return null;
  if (end !== null && (!Number.isFinite(end) || now > end)) return null;

  const value = Number(snapshot.discountValue ?? 0);
  let offerLabel = "SPECIAL OFFER";

  switch (snapshot.promotionType) {
    case "PERCENTAGE":
      offerLabel = `${value}% OFF`;
      break;
    case "FIXED":
      offerLabel = `₹${value} OFF`;
      break;
    case "BUY_X_GET_Y":
      offerLabel = `BUY ${snapshot.buyQuantity ?? "X"} GET ${snapshot.getQuantity ?? "Y"}`;
      break;
    case "COMBO":
      offerLabel = "COMBO OFFER";
      break;
  }

  if (snapshot.maxDiscount && snapshot.promotionType === "PERCENTAGE") {
    offerLabel += ` · UP TO ₹${snapshot.maxDiscount}`;
  }

  return {
  id: record.source_id || record.publishing_record_id || snapshot.name || "offer",
  title: snapshot.name || "Special Offer",
  description: snapshot.description || "Discover our latest offer.",
  offerLabel,
  priority: Number(snapshot.priority || 0),
  promotionType: snapshot.promotionType,
};
}

function ProductArtwork({ product }: { product: Product }) {
  return (
    <div className="product-art">
      <img
        src={product.image}
        alt={`${product.name} ${product.pack}`}
        className="product-real-image"
      />
    </div>
  );
}

export default function Home() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");

  // Published products from Fortuna Connect Hub.
  // Static products remain available as a fallback for local/demo continuity.
  // const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [stripBanners, setStripBanners] = useState<Banner[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [websitePages, setWebsitePages] =
  useState<StorefrontWebsitePageRecord[]>([]);
  const [websiteMenus, setWebsiteMenus] =
  useState<StorefrontWebsiteMenu[]>([]);
  useEffect(() => {
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
    console.log("STOREFRONT API BASE URL:", apiBaseUrl);

    if (!apiBaseUrl) {
      console.warn("NEXT_PUBLIC_API_BASE_URL is not configured. Storefront content could not be loaded.");
      return;
    }

    const controller = new AbortController();

    async function loadPublishedProducts() {
      try {

        console.log("API BASE URL:", apiBaseUrl);
        console.log("FRONTEND ORIGIN:", window.location.origin);
        const response = await fetch(
          `/api/storefront/fortuna/home`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            signal: controller.signal,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(`Storefront API returned ${response.status}`);
        }

        const result = (await response.json()) as StorefrontHomeResponse;

        if (!result.success || !result.data) {
          throw new Error("Storefront API response did not contain storefront data.");
        }

        const mappedBanners = (result.data.banners || [])
          .map((record) => ({
            banner: mapStorefrontBanner(record),
            sortOrder: record.content_snapshot?.sortOrder ?? 0,
          }))
          .filter(
            (item): item is { banner: Banner; sortOrder: number } =>
              item.banner !== null
          )
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => item.banner);

        const publishedBanners = mappedBanners.filter((banner) =>
          ["home_hero", "home_carousel"].includes(banner.placement || "")
        );
        const publishedStripBanners = mappedBanners.filter(
          (banner) => banner.placement === "promotional_strip"
        );

        const publishedPromotions = (result.data.promotions || [])
          .map(mapStorefrontPromotion)
          .filter((promotion): promotion is Promotion => promotion !== null)
          .sort((a, b) => b.priority - a.priority);

        setBanners(publishedBanners);
        setStripBanners(publishedStripBanners);
        setPromotions(publishedPromotions);
        const publishedPages = (result.data.websiteContent || [])
  .filter((record) => {
    const slug = record.content_snapshot?.slug;
    const title =
      record.content_snapshot?.title || record.title;

    return Boolean(slug && title);
  });

setWebsitePages(publishedPages);
setWebsiteMenus(result.data.websiteMenus || []);
        setActiveSlide(0);

        const publishedProducts = (result.data.products || [])
          .map(mapStorefrontProduct)
          .filter((product): product is Product => product !== null);

        setProducts(publishedProducts);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.error("Unable to load published storefront products:", error);
        // Keep the page usable; dynamic content remains empty until the API is available.
      }
    }

    loadPublishedProducts();

    return () => controller.abort();
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((product) => product.category).filter(Boolean)))],
    [products]
  );

  // Banner slider state
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Automatically rotate only when there is more than one published banner.
  useEffect(() => {
    if (isPaused || banners.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % banners.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [isPaused, banners.length]);

  function nextSlide() {
    if (banners.length <= 1) return;
    setActiveSlide((current) => (current + 1) % banners.length);
  }

  function previousSlide() {
    if (banners.length <= 1) return;
    setActiveSlide((current) => (current - 1 + banners.length) % banners.length);
  }

  const visibleProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          `${p.name} ${p.pack} ${p.category}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [category, query]
  );

  const itemCount = cart.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = cart.reduce(
    (sum, line) => sum + line.product.price * line.qty,
    0
  );
  const delivery = subtotal === 0 || subtotal >= 299 ? 0 : 25;
  const total = subtotal + delivery;

  function addToCart(product: Product) {
    setCart((current) => {
      const found = current.find(
        (line) => line.product.id === product.id
      );

      return found
        ? current.map((line) =>
            line.product.id === product.id
              ? { ...line, qty: line.qty + 1 }
              : line
          )
        : [...current, { product, qty: 1 }];
    });

    setCartOpen(true);
  }

  function changeQty(id: string | number, amount: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.product.id === id
            ? { ...line, qty: line.qty + amount }
            : line
        )
        .filter((line) => line.qty > 0)
    );
  }

  function placeDemoOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !address.trim()
    ) {
      return;
    }

    setOrderPlaced(true);
    setCart([]);
  }

  return (
    <main className="storefront" id="home">
      {/* <div className="announcement">
        <Sparkles size={14} />
        Fresh offers, refreshing moments
        <span>·</span>
        Free delivery on orders above ₹299
      </div> */}
      {stripBanners.map((banner) => (
        <div className="announcement" key={banner.id}>
          {banner.targetUrl ? (
            <a href={banner.targetUrl}>{banner.title}</a>
          ) : (
            <span>{banner.title}</span>
          )}
        </div>
      ))}

      {/* HEADER */}
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Fortuna home">
          <img
            src="/brand/fortuna-logo.png"
            alt="Fortuna Global Supply Chain Systems"
            className="fortuna-logo"
          />
        </a>

        <nav className={mobileMenu ? "main-nav nav-open" : "main-nav"}>
  <a href="#home" onClick={() => setMobileMenu(false)}>
    Home
  </a>

  <a href="#shop" onClick={() => setMobileMenu(false)}>
    Shop drinks
  </a>

  <a href="#offers" onClick={() => setMobileMenu(false)}>
    Offers
  </a>

    {websiteMenus
  .filter((menu) => !menu.parent_menu_id)
  .sort((a, b) => a.sort_order - b.sort_order)
  .map((parentMenu) => {
    const childMenus = websiteMenus
      .filter((menu) => menu.parent_menu_id === parentMenu.menu_id)
      .sort((a, b) => a.sort_order - b.sort_order);

    return (
      <div className="nav-dropdown" key={parentMenu.menu_id}>
        <a
          href={parentMenu.route_path}
          onClick={() => setMobileMenu(false)}
        >
          {parentMenu.menu_label}
          {childMenus.length > 0 && <span> ▾</span>}
        </a>

        {childMenus.length > 0 && (
          <div className="nav-dropdown-menu">
            {childMenus.map((childMenu) => (
              <a
                key={childMenu.menu_id}
                href={childMenu.route_path}
                onClick={() => setMobileMenu(false)}
              >
                {childMenu.menu_label}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  })}


</nav>



        <div className="header-actions">
          <label className="header-search">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                document
                  .getElementById("shop")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              placeholder="Search drinks"
            />
          </label>

          <button
            className="cart-button"
            onClick={() => setCartOpen(true)}
            aria-label="Open cart"
          >
            <ShoppingBag size={19} />
            <span>Cart</span>
            <b>{itemCount}</b>
          </button>

          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {/* DYNAMIC PUBLISHED HERO BANNERS */}
      {banners.length > 0 && (
        <section
          className="hero-slider"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPaused(false);
            }
          }}
        >
          <div className="slider-track">
            {banners.map((banner, index) => (
              <div
                key={banner.id}
                className={`hero-slide ${activeSlide === index ? "active" : ""}`}
                aria-hidden={activeSlide !== index}
              >
                {banner.targetUrl ? (
                  <a href={banner.targetUrl} aria-label={banner.title}>
                    <img
                      src={banner.image}
                      alt={banner.alt}
                      className="hero-slide-image"
                      fetchPriority={index === 0 ? "high" : "auto"}
                    />
                  </a>
                ) : (
                  <img
                    src={banner.image}
                    alt={banner.alt}
                    className="hero-slide-image"
                    fetchPriority={index === 0 ? "high" : "auto"}
                  />
                )}
                <div className="hero-slide-overlay" />
              </div>
            ))}
          </div>

          {banners.length > 1 && (
            <>
              <button
                className="slider-arrow slider-prev"
                onClick={previousSlide}
                aria-label="Previous banner"
                type="button"
              >
                <ChevronLeft size={28} />
              </button>

              <button
                className="slider-arrow slider-next"
                onClick={nextSlide}
                aria-label="Next banner"
                type="button"
              >
                <ChevronRight size={28} />
              </button>

              <div className="slider-bottom">
                <div className="slider-dots" aria-label="Banner navigation">
                  {banners.map((banner, index) => (
                    <button
                      key={banner.id}
                      type="button"
                      className={`slider-dot ${activeSlide === index ? "active" : ""}`}
                      onClick={() => setActiveSlide(index)}
                      aria-label={`Go to banner ${index + 1}`}
                      aria-current={activeSlide === index ? "true" : undefined}
                    />
                  ))}
                </div>

                <div className="slider-counter">
                  <span>{String(activeSlide + 1).padStart(2, "0")}</span>
                  <i />
                  <span>{String(banners.length).padStart(2, "0")}</span>
                </div>
              </div>
            </>
          )}

          <a href="#shop" className="slider-shop-link">
            Explore beverages <ArrowRight size={17} />
          </a>
        </section>
      )}

      {/* BENEFITS */}
      <section className="benefit-strip">
        <div>
          <Truck />
          <span>
            <b>Quick delivery</b>
            <small>At your doorstep</small>
          </span>
        </div>
        <div>
          <Droplets />
          <span>
            <b>Refreshment for all</b>
            <small>Something for every moment</small>
          </span>
        </div>
        <div>
          <ShieldCheck />
          <span>
            <b>Trusted experience</b>
            <small>Simple & secure checkout</small>
          </span>
        </div>
        <div>
          <Tag />
          <span>
            <b>Great offers</b>
            <small>More reasons to smile</small>
          </span>
        </div>
      </section>

      {/* PRODUCT CATALOGUE */}
      <section className="shop-section" id="shop">
        <div className="section-heading">
          <div>
            <div className="eyebrow dark-eyebrow">
              THE REFRESHMENT LINE-UP
            </div>
            <h2>
              Find your <em>favourite.</em>
            </h2>
            <p>Explore the drinks made for your kind of moment.</p>
          </div>

          <div className="product-count">
            {visibleProducts.length} PRODUCTS
            <SlidersHorizontal size={15} />
          </div>
        </div>

        <div className="filter-row">
          <div className="category-pills">
            {categories.map((item) => (
              <button
                key={item}
                className={
                  category === item
                    ? "category-pill active"
                    : "category-pill"
                }
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="mobile-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products"
            />
          </label>
        </div>

        <div className="product-grid">
          {visibleProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-image-wrap">
                <ProductArtwork product={product} />

                {product.tag && (
                  <span className="product-tag">{product.tag}</span>
                )}

                <button
                  className="wish-button"
                  aria-label={`Save ${product.name}`}
                >
                  <Heart size={17} />
                </button>
              </div>

              <div className="product-details">
                <span className="product-category">
                  {product.category}
                </span>
                <h3>{product.name}</h3>
                <p>{product.pack}</p>

                <div className="product-bottom">
                  <div>
                    <strong>₹{product.price}</strong>
                    {product.oldPrice && (
                      <del>₹{product.oldPrice}</del>
                    )}
                  </div>

                  <button
                    className="add-button"
                    onClick={() => addToCart(product)}
                  >
                    <Plus size={17} /> Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {visibleProducts.length === 0 && (
          <div className="empty-products">
            No drinks found. Try another search.
          </div>
        )}
      </section>

      
{/* PREMIUM DYNAMIC PUBLISHED OFFERS */}
{promotions.length > 0 && (
  <section className="offers-section" id="offers">
    <div className="offers-heading">
      <div className="eyebrow dark-eyebrow">
        EXCLUSIVE DEALS
      </div>
      <h2>
        Offers made for <em>you.</em>
      </h2>
      <p>
        Discover exciting savings on your favourite beverages.
      </p>
    </div>

    <div className="offers-grid">
      {promotions.map((promotion) => {
        const offerType = promotion.promotionType?.toUpperCase();

const OfferIcon =
  offerType === "PERCENTAGE"
    ? Percent
    : offerType === "FIXED"
      ? IndianRupee
      : offerType === "BUY_X_GET_Y"
        ? Gift
        : offerType === "COMBO"
          ? Package
          : Tag;

        return (
          <article className="offer-card" key={promotion.id}>
            <div className="offer-card-top">
              <div className="offer-icon">
                <OfferIcon size={25} strokeWidth={2.2} />
              </div>

              <span className="offer-type">
                SPECIAL OFFER
              </span>
            </div>

            <div className="offer-card-content">
              <span className="offer-label">
                {promotion.offerLabel}
              </span>

              <h3>{promotion.title}</h3>

              <p>{promotion.description}</p>
            </div>

            <div className="offer-card-footer">
              <a href="#shop" className="offer-shop-link">
                Shop the collection
                <ArrowRight size={17} />
              </a>

              <div className="offer-decoration">
                <OfferIcon size={35} strokeWidth={1.8} />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  </section>
)}
{promotions.length === 0 && <div id="offers" />}


     

      {/* ABOUT */}
      <section className="story-section" id="about">
        <div className="story-mark">F.</div>
        <div>
          <div className="eyebrow dark-eyebrow">
            A BETTER WAY TO REFRESH
          </div>
          <h2>
            Good moments
            <br />
            start with a <em>little fizz.</em>
          </h2>
        </div>
        <p>
          Welcome to the Jaipuria Beverages demo storefront,
          powered by Fortuna Connect Hub. A connected shopping
          experience where products, offers and store updates
          can be managed centrally.
        </p>
      </section>

      {/* NEWSLETTER */}
      <section className="newsletter">
        <div>
          <span className="eyebrow">STAY IN THE LOOP</span>
          <h2>
            Good things are
            <br />
            coming your way.
          </h2>
        </div>
        <p>
          Discover new arrivals, special offers and refreshing
          updates.
        </p>
        <a href="#shop">
          Explore the range <ArrowRight size={17} />
        </a>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <a
          className="footer-brand"
          href="#home"
          aria-label="Fortuna Connect Hub"
        >
          <img
            src="/brand/connect-hub-logo.png"
            alt="Fortuna Connect Hub"
            className="connect-hub-logo"
          />
        </a>

        <span>
          © 2026 Fortuna Global Supply Chain Systems ·
          Jaipuria Beverages Demo
        </span>

        <a href="#home">Back to top ↑</a>
      </footer>

      {/* CART DRAWER */}
      {cartOpen && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <aside className="cart-drawer">
            <div className="drawer-header">
              <div>
                <span className="eyebrow dark-eyebrow">
                  YOUR SELECTION
                </span>
                <h2>
                  Your cart <span>({itemCount})</span>
                </h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
              >
                <X />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="cart-empty">
                <div className="empty-icon">
                  <ShoppingBag size={28} />
                </div>
                <h3>Your cart is taking a break.</h3>
                <p>
                  Add your favourite drinks and they’ll show up here.
                </p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setCartOpen(false);
                    document
                      .getElementById("shop")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Explore drinks <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <>
                <div className="cart-lines">
                  {cart.map(({ product, qty }) => (
                    <div className="cart-line" key={product.id}>
                      <div
  className="cart-thumb"
  style={{ background: product.color }}
>
  {product.image ? (
    <img
      src={product.image}
      alt={`${product.name} ${product.pack}`}
      className="cart-product-image"
    />
  ) : (
    <b>{product.name.toLowerCase()}</b>
  )}
</div>

                      <div className="cart-line-info">
                        <b>{product.name}</b>
                        <small>{product.pack}</small>
                        <strong>₹{product.price * qty}</strong>

                        <div className="qty-control">
                          <button
                            onClick={() =>
                              changeQty(product.id, -1)
                            }
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>

                          <span>{qty}</span>

                          <button
                            onClick={() =>
                              changeQty(product.id, 1)
                            }
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <b>₹{subtotal}</b>
                  </div>

                  <div>
                    <span>Delivery</span>
                    <b>{delivery === 0 ? "FREE" : `₹${delivery}`}</b>
                  </div>

                  <div className="summary-total">
                    <span>Total</span>
                    <b>₹{total}</b>
                  </div>

                  <small>
                    {subtotal < 299
                      ? `Add ₹${299 - subtotal} more for free delivery.`
                      : "You unlocked free delivery!"}
                  </small>

                  <button
                    className="primary-button checkout-button"
                    onClick={() => {
                      setCheckoutOpen(true);
                      setCartOpen(false);
                    }}
                  >
                    Continue to checkout <ArrowRight size={17} />
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* CHECKOUT */}
      {checkoutOpen && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setCheckoutOpen(false);
            }
          }}
        >
          <section className="checkout-modal">
            <div className="drawer-header">
              <div>
                <span className="eyebrow dark-eyebrow">
                  ALMOST THERE
                </span>
                <h2>Delivery details</h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close checkout"
              >
                <X />
              </button>
            </div>

            {orderPlaced ? (
              <div className="order-success">
                <div className="success-icon">
                  <Check size={30} />
                </div>
                <h3>Order received!</h3>
                <p>
                  This is a front-end demo. Connect the checkout
                  to your backend and payment provider to receive
                  real orders in Connect Hub.
                </p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setCheckoutOpen(false);
                    setOrderPlaced(false);
                  }}
                >
                  Continue shopping
                </button>
              </div>
            ) : (
              <form
                className="checkout-form"
                onSubmit={placeDemoOrder}
              >
                <label>
                  Full name
                  <input
                    required
                    value={customerName}
                    onChange={(e) =>
                      setCustomerName(e.target.value)
                    }
                    placeholder="Enter your name"
                  />
                </label>

                <label>
                  Mobile number
                  <input
                    required
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value)
                    }
                    placeholder="10-digit mobile number"
                  />
                </label>

                <label>
                  Delivery address
                  <textarea
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House number, street, city, PIN code"
                    rows={3}
                  />
                </label>

                <div className="checkout-total">
                  <span>Order total</span>
                  <b>₹{total}</b>
                </div>

                <button
                  className="primary-button checkout-button"
                  type="submit"
                >
                  Place demo order <ArrowRight size={17} />
                </button>

                <p className="demo-disclaimer">
                  Demo only · No payment is collected and no real
                  order is submitted.
                </p>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

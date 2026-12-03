"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Download, LoaderCircle, PackagePlus, Plus, RefreshCw, Search, X } from "lucide-react";

type Product = { id: string; sku: string; name: string; brand: string | null; category: string | null; barcode: string | null; track_serial: boolean; selling_price: string | number; tax_rate: string | number; status: string; created_at: string };
const money = (amount: number | string) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(amount || 0));

export default function ProductMaster() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ sku: "", name: "", brand: "", category: "", barcode: "", sellingPrice: "", taxRate: "18", trackSerial: false });

  async function loadProducts() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load products.");
      setProducts(payload.products ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load product records."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadProducts(); }, []);

  const filtered = useMemo(() => products.filter((p) => [p.sku, p.name, p.brand, p.category, p.barcode].some((s) => (s || "").toLowerCase().includes(search.toLowerCase()))), [products, search]);
  function exportCsv() {
    const rows = [["SKU", "Product", "Brand", "Category", "Barcode", "Serial tracked", "Selling price", "Tax rate", "Status"], ...filtered.map((p) => [p.sku, p.name, p.brand || "", p.category || "", p.barcode || "", p.track_serial ? "Yes" : "No", p.selling_price, p.tax_rate, p.status])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); const link = document.createElement("a"); link.href = url; link.download = "star-gate-products.csv"; link.click(); URL.revokeObjectURL(url);
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not save product.");
      setNotice("Product created successfully."); setOpen(false); setForm({ sku: "", name: "", brand: "", category: "", barcode: "", sellingPrice: "", taxRate: "18", trackSerial: false }); await loadProducts();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save the product."); }
    finally { setSaving(false); }
  }

  return <div className="page-stack">
    <section className="page-heading"><div><div className="eyebrow-row"><span className="eyebrow">PRODUCTS / MASTER DATA</span><span className="live-pill"><i /> DB-BACKED CATALOGUE</span></div><h1>Product Master</h1><p>Maintain your retail catalogue, prices, tax and serial / IMEI requirements.</p></div><button className="primary-button" onClick={() => { setOpen(true); setError(""); }}><Plus size={17} /> Add Product</button></section>
    <section className="metric-grid mini-metrics"><div className="metric-card"><div className="metric-top"><span>Total products</span><span className="metric-icon red"><PackagePlus size={18} /></span></div><div className="metric-value">{products.length.toLocaleString("en-IN")}</div><div className="metric-foot"><span className="metric-caption">In the independent Star Gate database</span></div></div><div className="metric-card"><div className="metric-top"><span>Serial tracked</span><span className="metric-icon blue"><RefreshCw size={18} /></span></div><div className="metric-value">{products.filter((p) => p.track_serial).length.toLocaleString("en-IN")}</div><div className="metric-foot"><span className="metric-caption">IMEI / serial-controlled catalogue</span></div></div><div className="metric-card"><div className="metric-top"><span>Active products</span><span className="metric-icon blue"><PackagePlus size={18} /></span></div><div className="metric-value">{products.filter((p) => p.status === "active").length.toLocaleString("en-IN")}</div><div className="metric-foot"><span className="metric-caption">Available for store workflows</span></div></div><div className="metric-card"><div className="metric-top"><span>Current view</span><span className="metric-icon red"><Search size={18} /></span></div><div className="metric-value">{filtered.length.toLocaleString("en-IN")}</div><div className="metric-foot"><span className="metric-caption">Matching current search</span></div></div></section>
    <section className="surface-card product-table-card"><div className="table-toolbar"><div className="table-toolbar-title"><h2>Product catalogue</h2><span className="result-count">{filtered.length} records</span></div><div className="table-tools"><div className="table-search"><Search size={16} /><input aria-label="Search products" placeholder="Search SKU, product, brand…" value={search} onChange={(e) => setSearch(e.target.value)} /></div><button className="secondary-button" onClick={exportCsv}><Download size={16} /> Export CSV</button><button className="icon-button border-icon" onClick={() => void loadProducts()} title="Refresh"><RefreshCw size={16} /></button></div></div>
      {notice && <div className="success-message">{notice}</div>}{error && <div className="error-message inline-error">{error}</div>}
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Product / SKU</th><th>Brand / Category</th><th>Barcode</th><th>Serial tracking</th><th>Selling price</th><th>Tax</th><th>Status</th></tr></thead><tbody>{loading ? <tr><td colSpan={7} className="empty-cell"><LoaderCircle className="spin" size={18} /> Loading product catalogue…</td></tr> : filtered.length ? filtered.map((p) => <tr key={p.id}><td><b className="table-primary">{p.name}</b><small>{p.sku}</small></td><td><b>{p.brand || "—"}</b><small>{p.category || "Uncategorised"}</small></td><td>{p.barcode || "—"}</td><td>{p.track_serial ? <span className="status-pill blue-status">IMEI / serial</span> : <span className="text-muted">Not required</span>}</td><td className="money-cell">{money(p.selling_price)}</td><td>{Number(p.tax_rate)}%</td><td><span className={`status-pill ${p.status === "active" ? "paid" : "inactive"}`}>{p.status}</span></td></tr>) : <tr><td colSpan={7} className="empty-cell"><span className="empty-illustration"><PackagePlus size={25} /></span><b>{search ? "No matching products" : "Your catalogue is ready to start"}</b><span>{search ? "Try a different SKU, name or barcode." : "Add your first product. Product records will be saved only in the Star Gate database you configure."}</span>{!search && <button className="secondary-button" onClick={() => setOpen(true)}><Plus size={15} /> Create first product</button>}</td></tr>}</tbody></table></div><div className="table-footnote">Product records are stored in the independently configured Star Gate POS PostgreSQL database.</div>
    </section>
    {open && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="new-product-heading"><div className="modal-heading"><div><span className="eyebrow">PRODUCT MASTER</span><h2 id="new-product-heading">Create product</h2><p>Enter catalogue details for a product sold by your store.</p></div><button className="icon-button border-icon" onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button></div><form onSubmit={submit} className="product-form"><div className="form-grid"><label>SKU *<input required maxLength={64} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} placeholder="e.g. MOB-SAM-S25" /></label><label>Product name *<input required maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product display name" /></label><label>Brand<input value={form.brand} maxLength={100} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Samsung" /></label><label>Category<input value={form.category} maxLength={100} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Smartphones" /></label><label>Barcode<input value={form.barcode} maxLength={100} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="EAN / barcode" /></label><label>Selling price (₹) *<input required min="0" step="0.01" type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} placeholder="0.00" /></label><label>Tax rate (%)<select value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })}><option value="0">0%</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option></select></label><label className="checkbox-field"><input type="checkbox" checked={form.trackSerial} onChange={(e) => setForm({ ...form, trackSerial: e.target.checked })} /><span><b>Track serial / IMEI</b><small>Require unit-level traceability for this product.</small></span></label></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button><button type="submit" disabled={saving} className="primary-button">{saving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}{saving ? "Saving…" : "Create product"}</button></div></form></section></div>}
  </div>;
}

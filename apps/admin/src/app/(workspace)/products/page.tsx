import type { Metadata } from "next";
import ProductMaster from "@/components/product-master";
export const metadata: Metadata = { title: "Product Master" };
export default function ProductsPage() { return <ProductMaster />; }

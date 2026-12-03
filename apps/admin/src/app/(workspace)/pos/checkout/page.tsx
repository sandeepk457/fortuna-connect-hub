import type { Metadata } from "next";
import POSCheckout from "@/components/pos-checkout";
export const metadata: Metadata = { title: "POS Checkout" };
export default function POSCheckoutPage() { return <POSCheckout />; }

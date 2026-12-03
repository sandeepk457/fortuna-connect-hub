import Link from "next/link";
import { ArrowRight, BookOpen, Download, LockKeyhole, MonitorSmartphone } from "lucide-react";
import { notFound } from "next/navigation";
import { flatNavigation } from "@/lib/navigation";
import ModuleWorkspace from "@/components/module-workspace";

export default async function ModulePage({ params }: { params: Promise<{ segments: string[] }> }) {
  const { segments } = await params;
  const pathname = `/${segments.join("/")}`;
  const item = flatNavigation.find((x) => x.href === pathname);
  if (!item) notFound();
  return <ModuleWorkspace item={item} pathname={pathname} />;
}

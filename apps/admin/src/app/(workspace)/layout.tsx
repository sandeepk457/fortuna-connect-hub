import AppShell from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
export default async function WorkspaceLayout({children}:{children:React.ReactNode}){const user=await getCurrentUser();if(!user)redirect("/login");return <AppShell user={user}>{children}</AppShell>}

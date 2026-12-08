import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell";
import { getCurrentUser } from "@/lib/current-user";
import { RestaurantProvider } from "@/lib/store";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <RestaurantProvider>
      <AppShell user={user}>{children}</AppShell>
    </RestaurantProvider>
  );
}

import { redirect } from "next/navigation";
import { listStaff } from "@/actions/auth";
import { TeamScreen } from "@/app/(app)/equipo/team-screen";
import { Screen } from "@/components/screen";
import { getCurrentUser } from "@/lib/current-user";
import { canManageTeam } from "@/lib/permissions";

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user || !canManageTeam(user.role)) redirect("/");
  const staff = await listStaff();
  return (
    <Screen title="Equipo" subtitle="Cada persona entra con su Gmail y ve solo las pantallas de su rol. El mozo no cobra y cocina no ve la recaudación.">
      <TeamScreen staff={staff} actorRole={user.role} />
    </Screen>
  );
}

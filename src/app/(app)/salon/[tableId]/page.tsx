import { Comanda } from "@/app/(app)/salon/[tableId]/comanda";

export default async function ComandaPage({ params }: { params: Promise<{ tableId: string }> }) {
  const { tableId } = await params;
  return <Comanda tableId={tableId} />;
}

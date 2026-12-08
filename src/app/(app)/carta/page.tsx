"use client";

import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { money, STATION_LABEL } from "@/lib/format";
import { canEditMenu } from "@/lib/permissions";
import { useRestaurant } from "@/lib/store";

export default function MenuPage() {
  const user = useUser();
  const { ready, state, dispatch } = useRestaurant();
  if (!ready || !state) return <LoadingCopy />;
  const editable = canEditMenu(user.role);
  const categories = [...new Set(state.menu.map((item) => item.category))];

  return (
    <Screen title="Carta" subtitle="Precios finales de muestra. Cuando algo se corta, cocina o el encargado lo marcan agotado y el mozo ya no lo puede mandar.">
      <div className="space-y-6">
        {categories.map((category) => (
          <section key={category}>
            <h2 className="mb-2 text-sm font-medium tracking-wide text-muted uppercase">{category}</h2>
            <div className="card divide-y divide-line">
              {state.menu.filter((item) => item.category === category).map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className={`text-sm font-medium ${item.available ? "" : "text-muted line-through"}`}>{item.name}</p>
                    <p className="text-xs text-muted">{item.detail} · {STATION_LABEL[item.station]}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm">{money(item.price)}</p>
                    {editable ? (
                      <button
                        type="button"
                        className={`rounded-full px-3 py-1 text-xs ${item.available ? "bg-foam text-ok" : "bg-[#fde8ea] text-danger"}`}
                        onClick={() => dispatch({ type: "toggle-menu", role: user.role, actor: user.name, menuId: item.id })}
                      >
                        {item.available ? "Disponible" : "Agotado"}
                      </button>
                    ) : (
                      <span className="text-xs text-muted">{item.available ? "Disponible" : "Agotado"}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Screen>
  );
}

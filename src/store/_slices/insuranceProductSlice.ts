// =====================================================
// insuranceProductSlice.ts — 保険商品マスタ CRUD（W7）
// insuranceCompanySlice.ts と同じ方式（localStorage 永続化）
// =====================================================
import type { StateCreator } from "zustand";
import type { AppState } from "../_internal/types";
import type { InsuranceProduct } from "../../types";
import { uid } from "../_internal/constants";

const STORAGE_KEY = "nippou.insuranceProducts.v1";

function persist(products: InsuranceProduct[]) {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  }
}

export const createInsuranceProductSlice: StateCreator<
  AppState,
  [],
  [],
  Pick<
    AppState,
    "addInsuranceProduct" | "updateInsuranceProduct" | "setInsuranceProductActive"
  >
> = (set) => ({
  addInsuranceProduct: (partial) => {
    const newItem: InsuranceProduct = { ...partial, id: uid() };
    set((s) => {
      const updated = [...s.insuranceProducts, newItem];
      persist(updated);
      return { insuranceProducts: updated };
    });
    return newItem;
  },

  updateInsuranceProduct: (id, patch) => {
    set((s) => {
      const updated = s.insuranceProducts.map((p) =>
        p.id === id ? { ...p, ...patch, id: p.id } : p,
      );
      persist(updated);
      return { insuranceProducts: updated };
    });
  },

  setInsuranceProductActive: (id, isActive) => {
    set((s) => {
      const updated = s.insuranceProducts.map((p) =>
        p.id === id ? { ...p, isActive } : p,
      );
      persist(updated);
      return { insuranceProducts: updated };
    });
  },
});

// =====================================================
// appstate/masters.ts — 保険会社マスタ / 種目マスタ / チャネルマスタ slice of AppState
// =====================================================
import type {
  InsuranceCompany,
  InsuranceProduct,
  ProductCategoryMaster,
  SalesChannel,
} from "../../../types";

export interface AppStateMastersSlice {
  // Data
  insuranceCompanies: InsuranceCompany[];
  insuranceProducts: InsuranceProduct[];
  productCategories: ProductCategoryMaster[];
  salesChannels: SalesChannel[];

  // Actions: InsuranceCompany
  addInsuranceCompany: (
    partial: Omit<InsuranceCompany, "id">,
  ) => InsuranceCompany;
  updateInsuranceCompany: (
    id: string,
    patch: Partial<InsuranceCompany>,
  ) => void;
  removeInsuranceCompany: (id: string) => void;

  // Actions: InsuranceProduct（W7）
  addInsuranceProduct: (
    partial: Omit<InsuranceProduct, "id">,
  ) => InsuranceProduct;
  updateInsuranceProduct: (
    id: string,
    patch: Partial<InsuranceProduct>,
  ) => void;
  setInsuranceProductActive: (id: string, isActive: boolean) => void;

  // Actions: ProductCategoryMaster
  addProductCategory: (
    partial: Omit<ProductCategoryMaster, "id">,
  ) => ProductCategoryMaster;
  updateProductCategory: (
    id: string,
    patch: Partial<ProductCategoryMaster>,
  ) => void;
  removeProductCategory: (id: string) => void;

  // Actions: SalesChannel (チャネルマスタ)
  addSalesChannel: (partial: Omit<SalesChannel, "id">) => SalesChannel;
  updateSalesChannel: (id: string, patch: Partial<SalesChannel>) => void;
  removeSalesChannel: (id: string) => void;
}

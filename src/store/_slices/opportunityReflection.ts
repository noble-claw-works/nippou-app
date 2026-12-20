// =====================================================
// opportunityReflection — Doc4 反映（商談明細→契約）の事前検証と変更セット構築
// 純関数: state を変更しない。エラーは throw（全or無で中断）
// =====================================================
import type {
  Opportunity,
  Policy,
  ProposalProduct,
  ProductCategory,
} from "../_internal/types";
import { uid } from "../_internal/constants";
import { buildValueChange } from "../../utils/policyHistory";
import { buildNewPolicyFromProduct } from "../../utils/reflectionPolicyFactory";

export interface OpportunityReflectionPlan {
  newPolicies: Policy[];
  /** proposalProductId -> resultPolicyId（reflection 更新用） */
  resultMap: Map<string, string>;
  /** policyId -> 変更後 Policy（existing_change 用） */
  changedMap: Map<string, Policy>;
  reflected: Policy[];
}

export function planOpportunityReflection(
  opp: Opportunity,
  currentPolicies: Policy[],
  userId: string,
  now: string,
): OpportunityReflectionPlan {
  // ── 1) 事前検証（純粋・state 変更前）──
  // 対象行: mode が未設定なら "new" にフォールバック（§T4-05 既定）。
  type PlanItem =
    | { kind: "skip" }
    | { kind: "idempotent"; policy: Policy }
    | { kind: "new"; pp: ProposalProduct }
    | {
        kind: "existing_change";
        pp: ProposalProduct;
        before: Policy;
      };

  const plan: { pp: ProposalProduct; item: PlanItem }[] = [];
  for (const pp of opp.proposalProducts ?? []) {
    const mode = pp.reflection?.mode ?? "new";
    // G4: 保険料未確定の下書き商品は契約へ反映しない
    if (mode === "none" || pp.isDraft === true) {
      plan.push({ pp, item: { kind: "skip" } });
      continue;
    }
    // 冪等: 既に反映済み(resultPolicyId 実在)ならスキップ扱い（二重生成防止）
    const resultId = pp.reflection?.resultPolicyId;
    if (resultId) {
      const existing = currentPolicies.find((p) => p.id === resultId);
      if (existing) {
        plan.push({ pp, item: { kind: "idempotent", policy: existing } });
        continue;
      }
      // resultPolicyId があるが実在しない＝削除された → 競合（全or無で中断）
      throw new Error("REFLECT_CONFLICT_RESULT_MISSING");
    }
    if (mode === "existing_change") {
      const targetId = pp.reflection?.targetPolicyId;
      if (!targetId) throw new Error("REFLECT_TARGET_REQUIRED");
      const before = currentPolicies.find((p) => p.id === targetId);
      if (!before) throw new Error("REFLECT_TARGET_NOT_FOUND");
      // householdId 一致検証（§T4-05 候補制約）
      if (before.householdId !== opp.householdId) {
        throw new Error("REFLECT_TARGET_HOUSEHOLD_MISMATCH");
      }
      plan.push({ pp, item: { kind: "existing_change", pp, before } });
    } else {
      plan.push({ pp, item: { kind: "new", pp } });
    }
  }

  // ── 2) 変更セットを純粋に構築（この時点で state は未変更）──
  const newPolicies: Policy[] = [];
  // proposalProductId -> resultPolicyId（reflection 更新用）
  const resultMap = new Map<string, string>();
  // policyId -> 変更後 Policy（existing_change 用）
  const changedMap = new Map<string, Policy>();
  const reflected: Policy[] = [];

  for (const { pp, item } of plan) {
    if (item.kind === "skip") continue;
    if (item.kind === "idempotent") {
      reflected.push(item.policy);
      continue;
    }
    if (item.kind === "new") {
      const policy = buildNewPolicyFromProduct(opp, pp, userId, now, uid);
      policy.reflectionSource = {
        opportunityId: opp.id,
        proposalProductId: pp.id,
        mode: "new",
        reflectedAt: now,
        reflectedByUserId: userId,
      };
      newPolicies.push(policy);
      resultMap.set(pp.id, policy.id);
      reflected.push(policy);
    } else {
      // existing_change: before を複製し、商品行の値で上書き
      const before = item.before;
      const after: Policy = {
        ...before,
        insurer: pp.insurer,
        productName: pp.productName,
        productCategory: pp.productCategory as ProductCategory,
        monthlyPremium: pp.monthlyPremium,
        status: "pending", // 見込（申込中）。確定集計からは非算入（§0-②）
        reflectionSource: {
          opportunityId: opp.id,
          proposalProductId: pp.id,
          mode: "existing_change",
          reflectedAt: now,
          reflectedByUserId: userId,
        },
        updatedAt: now,
      };
      // 主契約 coverage の faceAmount を反映（存在時）
      if (pp.faceAmount !== undefined) {
        const covs = [...(before.coverages ?? [])];
        const mainIdx = covs.findIndex((c) => c.isMain);
        if (mainIdx >= 0) {
          covs[mainIdx] = { ...covs[mainIdx], faceAmount: pp.faceAmount };
        }
        after.coverages = covs;
      }
      const change = buildValueChange(before, after, {
        changedByUserId: userId,
        source: "doc4_reflection",
        opportunityId: opp.id,
        changedAt: now,
      });
      if (change) {
        after.valueHistory = [...(before.valueHistory ?? []), change];
      }
      changedMap.set(before.id, after);
      resultMap.set(pp.id, after.id);
      reflected.push(after);
    }
  }

  return { newPolicies, resultMap, changedMap, reflected };
}

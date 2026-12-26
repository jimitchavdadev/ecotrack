export interface Summary {
  period: string;
  period_id: number;
  status: string;
  scope1_tonnes: number;
  scope2_tonnes: number;
  scope3_tonnes: number;
  total_tonnes: number;
  record_count: number;
}

export interface ReportingPeriod {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: "open" | "closed" | "verified" | string;
}

export interface EmissionFactor {
  id: number;
  category: string;
  scope: 1 | 2 | 3 | number;
  unit: string;
  kg_co2e_per_unit: number;
  source_standard: string;
  version: string;
}

export interface ActivityRecord {
  id: number;
  facility: string;
  quantity: number;
  co2e_kg: number;
  evidence_ref: string;
  factor_id: number;
  factor__category: string;
  factor__scope: number;
  factor__unit: string;
  created_at: string;
}

export interface ReductionScenario {
  id: number;
  name: string;
  renewable_shift_pct: number;
  fleet_electrification_pct: number;
  baseline_tonnes: number;
  projected_tonnes: number;
  abated_tonnes: number;
  created_at?: string;
}

export interface InventoryResponse {
  summary: Summary;
  active_period_id: number;
  periods: ReportingPeriod[];
  activities: ActivityRecord[];
  total_activities: number;
  factors: EmissionFactor[];
  scenarios: ReductionScenario[];
}

export interface AuthUser {
  username: string;
  token: string;
}

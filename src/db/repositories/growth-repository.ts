import { createRepository } from "@/db/repositories/create-repository";
import type { GrowthMeasurementRecord } from "@/db/schema";

const base = createRepository<GrowthMeasurementRecord>(
  "growthMeasurements",
  (db) => db.growthMeasurements,
);

export const createGrowthMeasurement = base.create;
export const getGrowthMeasurement = base.get;
export const updateGrowthMeasurement = base.update;
export const removeGrowthMeasurement = base.remove;

export async function listGrowthMeasurementsForBaby(
  babyId: string,
): Promise<GrowthMeasurementRecord[]> {
  const all = await base.list();
  return all
    .filter((m) => m.babyId === babyId)
    .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
}

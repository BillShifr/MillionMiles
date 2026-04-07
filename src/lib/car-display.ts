import {
  bodyTypeTranslation,
  makeTranslation,
  modelTranslation,
  transmissionTranslation,
  translateMakeLeadingJa,
  translateStrict,
} from "@/lib/translation";

export type CarListingLabelInput = {
  make: string;
  makeJa: string | null;
  model: string;
  modelJa: string | null;
};

/**
 * CarSensor list titles often put the model name in the first token (stored as `make` / `makeJa`);
 * the rest is trim text in `modelJa` with no model keyword. Resolve model from "make" columns too.
 */
export const carListingLabel = (car: CarListingLabelInput): string => {
  const make =
    translateStrict(car.makeJa, makeTranslation) ??
    translateStrict(car.make, makeTranslation) ??
    translateMakeLeadingJa(car.makeJa) ??
    translateMakeLeadingJa(car.modelJa) ??
    translateMakeLeadingJa(car.make) ??
    translateMakeLeadingJa(car.model);

  let model =
    translateStrict(car.modelJa, modelTranslation) ??
    translateStrict(car.model, modelTranslation) ??
    translateStrict(car.makeJa, modelTranslation) ??
    translateStrict(car.make, modelTranslation);

  if (make && make === model) {
    model = null;
  }

  const parts = [make, model].filter(Boolean);
  if (parts.length > 0) return parts.join(" ");
  return "Vehicle";
};

export const bodyTypeLabel = (raw: string | null | undefined) =>
  translateStrict(raw, bodyTypeTranslation);

export const transmissionLabel = (raw: string | null | undefined) =>
  translateStrict(raw, transmissionTranslation);

import { z } from "zod";
import { emptySetup, setupSchema, type BarcodeSetup } from "./barcode-catalog";

export const personalSetupSchema = z.object(setupSchema.shape).omit({ bulk: true }).strict();

export const workspaceSchema = z.object({
  catalog: setupSchema,
  customer: z.object({ name: z.string(), defaultTemplate: z.string() }),
  allowCustomization: z.boolean(),
  personal: z.unknown(),
  revision: z.number().int().nonnegative(),
});

export type BarcodeWorkspace = {
  catalog: BarcodeSetup;
  managed: BarcodeSetup;
  personal: z.infer<typeof personalSetupSchema>;
  customer: { name: string; defaultTemplate: string };
  allowCustomization: boolean;
  revision: number;
  personalNeedsReview: boolean;
};

export function combinedSetup(managed: BarcodeSetup, personal: BarcodeSetup): BarcodeSetup {
  return {
    ...(managed.bulk ? { bulk: managed.bulk } : {}),
    fields: [...managed.fields, ...personal.fields],
    stocks: [...managed.stocks, ...personal.stocks],
    templates: [...managed.templates, ...personal.templates],
  };
}

export function workspaceFromData(data: unknown): BarcodeWorkspace {
  const value = workspaceSchema.parse(data);
  const parsed = personalSetupSchema.safeParse(value.personal);
  const personal = value.allowCustomization && parsed.success ? parsed.data : emptySetup;
  const merged = setupSchema.safeParse(combinedSetup(value.catalog, personal));
  return {
    ...value, managed: value.catalog, personal,
    catalog: merged.success ? merged.data : value.catalog,
    personalNeedsReview: value.allowCustomization && (!parsed.success || !merged.success),
  };
}

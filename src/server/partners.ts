import type { PartnerLinks } from "@/domain/billing/partners.ts";
import { env } from "@/lib/env.ts";

/** The partner links this deployment has (docs/partner-links.md). */
export const partnerLinks: PartnerLinks = {
  insurance: env.PARTNER_INSURANCE_URL,
  car: env.PARTNER_CAR_URL,
  tours: env.PARTNER_TOURS_URL,
  esim: env.PARTNER_ESIM_URL,
};

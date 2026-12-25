import { z } from "zod";

const shortLinkDomainChoiceSchema = z.string().nullable();

export const shortLinkDomainChoicesSchema = z.object({
  share: shortLinkDomainChoiceSchema,
  catalog: shortLinkDomainChoiceSchema,
  trade: shortLinkDomainChoiceSchema,
});

import { z } from "zod";
import { name, reference } from "../shared/schema";

export const organizationSchema = z.object({ name });
export const invitationSchema = z.object({ organizationId: reference, email: z.string().trim().toLowerCase().email() });
export const teamSchema = z.object({ organizationId: reference, name });

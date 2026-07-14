import { z } from 'zod';

const coordinates = { latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) };
const baseProfile = z.object({ displayName: z.string().trim().min(2).max(80), city: z.string().trim().min(2).max(80), phone: z.string().trim().min(7).max(24), about: z.string().trim().max(1000).default(''), activities: z.array(z.string().trim().min(1).max(50)).max(12), ...coordinates });

export const profileSchema = z.discriminatedUnion('role', [
  baseProfile.extend({ role: z.literal('parent'), children: z.array(z.object({ age: z.number().int().min(0).max(18), specialNeeds: z.string().trim().max(500).default(''), allergies: z.string().trim().max(500).default('') })).min(1).max(10) }),
  baseProfile.extend({ role: z.literal('nanny'), educationLevel: z.enum(['High school', 'Childcare certificate', 'College', 'Bachelor’s degree', 'Master’s degree', 'Other']), experienceYears: z.number().int().min(0).max(60), availability: z.enum(['Weekdays', 'Evenings', 'Weekends', 'Live-in', 'Flexible']), referrals: z.array(z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().min(7).max(24), relationship: z.string().trim().min(2).max(80), letter: z.string().trim().min(20).max(3000) })).max(5) })
]);

export const safeParseProfile = (body) => profileSchema.safeParse(body);

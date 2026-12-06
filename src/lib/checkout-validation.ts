import { z } from 'zod';
export const deliveryAddressSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  pincode: z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
  address: z.string().trim().min(5, 'Enter your street address').max(300),
  city: z.string().trim().min(2).max(100), state: z.string().trim().min(2).max(100), landmark: z.string().max(200).optional(),
});
export const checkoutSchema = z.object({
  requestId: z.string().uuid(),
  lines: z.array(z.object({ productId: z.string().min(1), color: z.string().min(1), size: z.string().optional(), qty: z.number().int().min(1).max(10) })).min(1).max(50),
  address: deliveryAddressSchema,
  deliveryMethod: z.enum(['standard','express']),
  couponCode: z.string().max(40).optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

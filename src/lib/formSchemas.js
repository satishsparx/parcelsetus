import { z } from 'zod';

const phoneSchema = z
  .string()
  .refine(
    value => value.replace(/\D/g, '').length >= 8,
    'Enter a phone number with at least 8 digits.',
  );
const pinSchema = z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code.');
const addressSchema = z.string().trim().min(5, 'Enter an address with at least 5 characters.');

export const addressFormSchema = z.object({
  label: z.string().trim().min(1, 'Enter a label for this address.'),
  contactName: z.string().trim().min(1, 'Enter a contact name.'),
  phone: z.string(),
  address: z.string().trim().min(5, 'Enter a full address.'),
  pin: pinSchema,
  city: z.string(),
  state: z.string(),
  default: z.boolean(),
});

export const bookingSchema = z
  .object({
    pickupName: z.string().trim().min(1, 'Enter a pickup contact name.'),
    pickupPhone: phoneSchema,
    pickupAddress: z.string().trim().min(5, 'Enter a pickup address with at least 5 characters.'),
    pickupPin: pinSchema,
    pickupCity: z.string(),
    pickupState: z.string(),
    recipient: z.string().trim().min(1, 'Enter the recipient’s name.'),
    phone: phoneSchema,
    address: addressSchema,
    pin: pinSchema,
    city: z.string(),
    state: z.string(),
    weight: z.coerce.number().positive('Enter a weight above 0.'),
    length: z.coerce.number().positive('Enter a length above 0.'),
    width: z.coerce.number().positive('Enter a width above 0.'),
    height: z.coerce.number().positive('Enter a height above 0.'),
    description: z.string(),
    value: z.string(),
    payment: z.string(),
    cod: z.string().optional(),
    whatsappOptIn: z.boolean(),
  })
  .superRefine((values, context) => {
    if (
      values.payment === 'COD' &&
      (!Number.isFinite(Number(values.cod)) || Number(values.cod) <= 0)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['cod'],
        message: 'Enter an amount greater than ₹0.',
      });
    }
  });

export const profileFormSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter your full name.'),
  email: z.string().trim().email('Enter a valid email address.'),
  mobile: z.string(),
  businessName: z.string(),
  businessAddress: z.string(),
  gstin: z.string(),
});

export const passwordLinkSchema = z.object({
  password: z.string().min(10, 'Use at least 10 characters.').max(128),
});

export const authSchemas = {
  login: z.object({
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(1, 'Enter your password.'),
  }),
  register: z
    .object({
      fullName: z.string().trim().min(2, 'Enter your name (at least 2 characters).'),
      email: z.string().trim().email('Enter a valid email address.'),
      mobile: z.string(),
      password: z.string().min(10, 'Use at least 10 characters.').max(128),
      businessName: z.string(),
      accountType: z.enum(['Individual', 'Business']),
      confirmPassword: z.string().min(10, 'Confirm your password.'),
    })
    .refine(values => values.password === values.confirmPassword, {
      path: ['confirmPassword'],
      message: 'Your passwords do not match.',
    }),
  forgot: z.object({
    email: z.string().trim().email('Enter a valid email address.'),
  }),
  reset: z.object({
    password: z.string().min(10, 'Use at least 10 characters.').max(128),
  }),
};

const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const enquirySchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(6, 'Valid phone number is required'),
  courseId: z.string().optional(),
  courseName: z.string().min(1, 'Selected course is required'),
  message: z.string().min(5, 'Message is required'),
  source: z.string().optional(),
});

const couponValidateSchema = z.object({
  code: z.string().min(1, 'Coupon code is required'),
  courseIds: z.array(z.string()).min(1, 'At least one course is required'),
});

const createPaymentOrderSchema = z.object({
  courseIds: z.array(z.string()).min(1, 'Select at least one course'),
  couponCode: z.string().optional(),
  paymentMethod: z.string().optional(),
  billingDetails: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
  enquirySchema,
  couponValidateSchema,
  createPaymentOrderSchema,
};

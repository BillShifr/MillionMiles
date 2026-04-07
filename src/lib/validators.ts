import { z } from "zod";

export const loginSchema = z.object({
  login: z.string().min(1, "Login is required"),
  password: z.string().min(1, "Password is required"),
});

export const carsQuerySchema = z.object({
  make: z.string().optional(),
  model: z.string().optional(),
  yearFrom: z.coerce.number().int().optional(),
  yearTo: z.coerce.number().int().optional(),
  priceFrom: z.coerce.number().int().optional(),
  priceTo: z.coerce.number().int().optional(),
  mileageFrom: z.coerce.number().int().optional(),
  mileageTo: z.coerce.number().int().optional(),
  bodyType: z.string().optional(),
  sortBy: z.enum(["price", "year", "mileage", "createdAt", "make"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CarsQuery = z.infer<typeof carsQuerySchema>;
export type LoginInput = z.infer<typeof loginSchema>;

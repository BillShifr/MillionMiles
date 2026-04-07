import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { carsQuerySchema } from "@/lib/validators";
import { Prisma } from "@/generated/prisma/client";
import CarCard from "@/components/CarCard";
import CarsFilter from "@/components/CarsFilter";
import LoadMoreButton from "@/components/LoadMoreButton";
import Navbar from "@/components/Navbar";
import { pickCoverImage } from "@/lib/car-images";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

interface CarsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const CarsPage = async ({ searchParams }: CarsPageProps) => {
  const rawParams = await searchParams;
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    if (typeof v === "string") flat[k] = v;
    else if (Array.isArray(v) && v[0]) flat[k] = v[0];
  }

  const parsed = carsQuerySchema.safeParse(flat);
  const filters = parsed.success
    ? parsed.data
    : {
        sortBy: "createdAt" as const,
        sortOrder: "desc" as const,
        limit: 20,
      };

  const where: Prisma.CarWhereInput = {};

  if (parsed.success) {
    const {
      make,
      model,
      yearFrom,
      yearTo,
      priceFrom,
      priceTo,
      mileageFrom,
      mileageTo,
      bodyType,
    } = filters;
    if (make) where.make = { contains: make, mode: "insensitive" };
    if (model) where.model = { contains: model, mode: "insensitive" };
    if (bodyType) where.bodyType = { equals: bodyType, mode: "insensitive" };
    if (yearFrom || yearTo) {
      where.year = {};
      if (yearFrom) where.year.gte = yearFrom;
      if (yearTo) where.year.lte = yearTo;
    }
    if (priceFrom || priceTo) {
      where.price = {};
      if (priceFrom) where.price.gte = priceFrom;
      if (priceTo) where.price.lte = priceTo;
    }
    if (mileageFrom || mileageTo) {
      where.mileage = {};
      if (mileageFrom) where.mileage.gte = mileageFrom;
      if (mileageTo) where.mileage.lte = mileageTo;
    }
  }

  const limit = filters.limit ?? 20;
  const [cars, total] = await Promise.all([
    prisma.car.findMany({
      where,
      orderBy: { [filters.sortBy ?? "createdAt"]: filters.sortOrder ?? "desc" },
      take: limit + 1,
      select: {
        id: true,
        make: true,
        makeJa: true,
        model: true,
        modelJa: true,
        year: true,
        price: true,
        priceCurrency: true,
        mileage: true,
        bodyType: true,
        transmission: true,
        imageUrl: true,
        images: true,
      },
    }),
    prisma.car.count({ where }),
  ]);

  const hasMore = cars.length > limit;
  const items = hasMore ? cars.slice(0, limit) : cars;
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Cars</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {total.toLocaleString()} vehicles found
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row">
          <aside className="w-full shrink-0 lg:w-72">
            <Suspense
              fallback={
                <div className="h-96 animate-pulse rounded-xl bg-[var(--accent)]" />
              }
            >
              <CarsFilter />
            </Suspense>
          </aside>

          <section className="flex-1">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--card-border)] py-20">
                <p className="text-lg font-medium text-[var(--muted)]">No cars found</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Try adjusting your filters
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((car) => (
                    <CarCard
                      key={car.id}
                      id={car.id}
                      make={car.make}
                      makeJa={car.makeJa}
                      model={car.model}
                      modelJa={car.modelJa}
                      year={car.year}
                      price={car.price}
                      priceCurrency={car.priceCurrency}
                      mileage={car.mileage}
                      bodyType={car.bodyType}
                      transmission={car.transmission}
                      imageUrl={pickCoverImage(car)}
                    />
                  ))}
                </div>

                <Suspense fallback={null}>
                  <LoadMoreButton nextCursor={nextCursor} hasMore={hasMore} />
                </Suspense>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default CarsPage;

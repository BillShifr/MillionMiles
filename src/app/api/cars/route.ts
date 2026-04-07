import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { carsQuerySchema } from "@/lib/validators";
import { Prisma } from "@/generated/prisma/client";

export const GET = async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const rawParams = Object.fromEntries(searchParams.entries());
    const parsed = carsQuerySchema.safeParse(rawParams);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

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
      sortBy,
      sortOrder,
      cursor,
      limit,
    } = parsed.data;

    const where: Prisma.CarWhereInput = {};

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

    const orderBy: Prisma.CarOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const take = limit + 1;
    const queryArgs: Prisma.CarFindManyArgs = {
      where,
      orderBy,
      take,
      select: {
        id: true,
        externalId: true,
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
        color: true,
        imageUrl: true,
        images: true,
        url: true,
        createdAt: true,
      },
    };

    if (cursor) {
      queryArgs.cursor = { id: cursor };
      queryArgs.skip = 1;
    }

    const cars = await prisma.car.findMany(queryArgs);

    const hasMore = cars.length > limit;
    const items = hasMore ? cars.slice(0, limit) : cars;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    const total = await prisma.car.count({ where });

    const response = NextResponse.json({
      items,
      nextCursor,
      hasMore,
      total,
    });

    response.headers.set(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=7200"
    );

    return response;
  } catch (error) {
    console.error("[API] Cars error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
};

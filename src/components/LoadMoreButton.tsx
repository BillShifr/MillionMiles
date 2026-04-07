"use client";

import Image from "next/image";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { pickCoverImage } from "@/lib/car-images";
import { carListingLabel } from "@/lib/car-display";

interface LoadMoreButtonProps {
  nextCursor: string | null;
  hasMore: boolean;
}

type CarApiItem = {
  id: string;
  make: string;
  makeJa: string | null;
  model: string;
  modelJa: string | null;
  year: number | null;
  price: number | null;
  imageUrl: string | null;
  images: string[];
};

const LoadMoreButton = ({ nextCursor, hasMore }: LoadMoreButtonProps) => {
  const searchParams = useSearchParams();
  const [loadedCars, setLoadedCars] = useState<CarApiItem[]>([]);
  const [currentCursor, setCurrentCursor] = useState(nextCursor);
  const [currentHasMore, setCurrentHasMore] = useState(hasMore);
  const [isLoading, setIsLoading] = useState(false);

  const loadMore = async () => {
    if (!currentCursor || isLoading) return;
    setIsLoading(true);

    try {
      const params = new URLSearchParams(searchParams.toString());
      params.set("cursor", currentCursor);

      const res = await fetch(`/api/cars?${params.toString()}`);
      const data: { items: CarApiItem[]; nextCursor: string | null; hasMore: boolean } =
        await res.json();

      setLoadedCars((prev) => [...prev, ...data.items]);
      setCurrentCursor(data.nextCursor);
      setCurrentHasMore(data.hasMore);
    } catch (err) {
      console.error("Failed to load more:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentHasMore && loadedCars.length === 0) return null;

  return (
    <div className="mt-8">
      {loadedCars.length > 0 && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loadedCars.map((car) => {
            const cover = pickCoverImage(car);
            const title = carListingLabel(car);
            return (
              <a
                key={car.id}
                href={`/cars/${car.id}`}
                className="group block overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-sm transition-all hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--accent)]">
                  {cover ? (
                    <Image
                      src={cover}
                      alt={title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--muted)]">
                      No Image
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <h3 className="truncate text-base font-semibold">{title}</h3>
                    {car.year && (
                      <span className="shrink-0 text-sm text-[var(--muted)]">
                        {car.year}
                      </span>
                    )}
                  </div>
                  <p className="text-xl font-bold text-[var(--primary)]">
                    {car.price ? `¥${car.price.toLocaleString()}` : "Price on request"}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      )}

      {currentHasMore && (
        <div className="text-center">
          <button
            onClick={loadMore}
            disabled={isLoading}
            className="rounded-lg border border-[var(--card-border)] px-8 py-3 text-sm font-medium transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
          >
            {isLoading ? "Loading..." : "Load More"}
          </button>
        </div>
      )}
    </div>
  );
};

export default LoadMoreButton;

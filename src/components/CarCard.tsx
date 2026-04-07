import Link from "next/link";
import Image from "next/image";
import { bodyTypeLabel, carListingLabel, transmissionLabel } from "@/lib/car-display";

interface CarCardProps {
  id: string;
  make: string;
  makeJa: string | null;
  model: string;
  modelJa: string | null;
  year: number | null;
  price: number | null;
  priceCurrency: string;
  mileage: number | null;
  bodyType: string | null;
  transmission: string | null;
  imageUrl: string | null;
}

const formatPrice = (price: number | null, currency: string): string => {
  if (!price) return "Price on request";
  if (currency === "JPY") {
    return `¥${price.toLocaleString()}`;
  }
  return `$${price.toLocaleString()}`;
};

const formatMileage = (km: number | null): string => {
  if (!km) return "N/A";
  return `${km.toLocaleString()} km`;
};

const CarCard = ({
  id,
  make,
  makeJa,
  model,
  modelJa,
  year,
  price,
  priceCurrency,
  mileage,
  bodyType,
  transmission,
  imageUrl,
}: CarCardProps) => {
  const title = carListingLabel({ make, makeJa, model, modelJa });
  const bodyLabel = bodyTypeLabel(bodyType);
  const transLabel = transmissionLabel(transmission);

  return (
    <Link href={`/cars/${id}`} prefetch={false} className="group block">
      <div className="overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-sm transition-all hover:shadow-md">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--accent)]">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[var(--muted)]">
              <svg
                className="h-16 w-16"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}
        </div>

        <div className="p-4">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <h3 className="truncate text-base font-semibold">{title}</h3>
            {year && <span className="shrink-0 text-sm text-[var(--muted)]">{year}</span>}
          </div>

          <p className="mb-3 text-xl font-bold text-[var(--primary)]">
            {formatPrice(price, priceCurrency)}
          </p>

          <div className="flex flex-wrap gap-2 text-xs text-[var(--muted)]">
            {mileage != null && (
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-1">
                {formatMileage(mileage)}
              </span>
            )}
            {bodyLabel && (
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-1">
                {bodyLabel}
              </span>
            )}
            {transLabel && (
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-1">
                {transLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default CarCard;

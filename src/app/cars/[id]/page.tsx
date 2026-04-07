import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import Navbar from "@/components/Navbar";
import CarImageCarousel from "@/components/CarImageCarousel";
import { carListingLabel } from "@/lib/car-display";
import { normalizeGalleryUrls } from "@/lib/car-images";
import {
  bodyTypeTranslation,
  colorTranslation,
  driveTypeTranslation,
  fuelTypeTranslation,
  transmissionTranslation,
  translateStrict,
} from "@/lib/translation";

/** Cache full route; avoid prebuilding hundreds of IDs (slow cold navigations in dev). */
export const revalidate = 300;

interface CarDetailPageProps {
  params: Promise<{ id: string }>;
}

const formatPrice = (price: number | null, currency: string): string => {
  if (!price) return "Price on request";
  if (currency === "JPY") return `¥${price.toLocaleString()}`;
  return `$${price.toLocaleString()}`;
};

const formatMileage = (km: number | null): string => {
  if (!km) return "N/A";
  return `${km.toLocaleString()} km`;
};

const CarDetailPage = async ({ params }: CarDetailPageProps) => {
  const { id } = await params;

  const car = await prisma.car.findUnique({
    where: { id },
    select: {
      id: true,
      url: true,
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
      fuelType: true,
      driveType: true,
      color: true,
      imageUrl: true,
      images: true,
    },
  });

  if (!car) notFound();

  /**
   * Only values we normalize via scraper dictionaries (reliable), not free-form JP text.
   * No description, no region (no trustworthy JP→EN mapping in code).
   */
  const listingTitle = carListingLabel(car);

  const specs = [
    { label: "Year", value: car.year?.toString() },
    { label: "Mileage", value: formatMileage(car.mileage) },
    { label: "Body Type", value: translateStrict(car.bodyType, bodyTypeTranslation) },
    {
      label: "Transmission",
      value: translateStrict(car.transmission, transmissionTranslation),
    },
    { label: "Fuel Type", value: translateStrict(car.fuelType, fuelTypeTranslation) },
    { label: "Drive Type", value: translateStrict(car.driveType, driveTypeTranslation) },
    { label: "Color", value: translateStrict(car.color, colorTranslation) },
  ].filter((s) => s.value && s.value !== "N/A");

  const allImages = normalizeGalleryUrls(
    car.images.length > 0 ? car.images : car.imageUrl ? [car.imageUrl] : []
  );

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Link
          href="/cars"
          className="mb-4 inline-flex items-center gap-1 text-sm text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Cars
        </Link>

        <div className="overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-sm">
          <CarImageCarousel key={car.id} images={allImages} imageAlt={listingTitle} />

          <div className="p-6 sm:p-8">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">{listingTitle}</h1>
              </div>
              <p className="text-3xl font-bold text-[var(--primary)]">
                {formatPrice(car.price, car.priceCurrency)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {specs.map((spec) => (
                <div key={spec.label} className="rounded-lg bg-[var(--accent)] p-3">
                  <p className="text-xs text-[var(--muted)]">{spec.label}</p>
                  <p className="mt-0.5 font-medium">{spec.value}</p>
                </div>
              ))}
            </div>

            {car.url && (
              <div className="mt-6 border-t border-[var(--card-border)] pt-6">
                <a
                  href={car.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
                >
                  View on CarSensor
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </a>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default CarDetailPage;

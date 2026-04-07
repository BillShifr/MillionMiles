"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

const MAKES = [
  "Toyota",
  "Honda",
  "Nissan",
  "Mazda",
  "Subaru",
  "Mitsubishi",
  "Suzuki",
  "Daihatsu",
  "Lexus",
  "Mercedes-Benz",
  "BMW",
  "Audi",
  "Volkswagen",
  "Porsche",
  "Volvo",
  "Tesla",
];

const BODY_TYPES = [
  "Sedan",
  "SUV",
  "Hatchback",
  "Wagon",
  "Minivan",
  "Coupe",
  "Convertible",
  "Kei Car",
  "Pickup",
  "Van",
  "Compact",
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest First" },
  { value: "createdAt:asc", label: "Oldest First" },
  { value: "price:asc", label: "Price: Low to High" },
  { value: "price:desc", label: "Price: High to Low" },
  { value: "year:desc", label: "Year: Newest" },
  { value: "year:asc", label: "Year: Oldest" },
  { value: "mileage:asc", label: "Mileage: Low to High" },
  { value: "mileage:desc", label: "Mileage: High to Low" },
];

const CarsFilter = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [make, setMake] = useState(searchParams.get("make") ?? "");
  const [model, setModel] = useState(searchParams.get("model") ?? "");
  const [yearFrom, setYearFrom] = useState(searchParams.get("yearFrom") ?? "");
  const [yearTo, setYearTo] = useState(searchParams.get("yearTo") ?? "");
  const [priceFrom, setPriceFrom] = useState(searchParams.get("priceFrom") ?? "");
  const [priceTo, setPriceTo] = useState(searchParams.get("priceTo") ?? "");
  const [bodyType, setBodyType] = useState(searchParams.get("bodyType") ?? "");
  const [sort, setSort] = useState(
    `${searchParams.get("sortBy") ?? "createdAt"}:${searchParams.get("sortOrder") ?? "desc"}`
  );

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams();
    if (make) params.set("make", make);
    if (model) params.set("model", model);
    if (yearFrom) params.set("yearFrom", yearFrom);
    if (yearTo) params.set("yearTo", yearTo);
    if (priceFrom) params.set("priceFrom", priceFrom);
    if (priceTo) params.set("priceTo", priceTo);
    if (bodyType) params.set("bodyType", bodyType);

    const [sortBy, sortOrder] = sort.split(":");
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);

    startTransition(() => {
      router.push(`/cars?${params.toString()}`);
    });
  }, [make, model, yearFrom, yearTo, priceFrom, priceTo, bodyType, sort, router]);

  const resetFilters = () => {
    setMake("");
    setModel("");
    setYearFrom("");
    setYearTo("");
    setPriceFrom("");
    setPriceTo("");
    setBodyType("");
    setSort("createdAt:desc");
    startTransition(() => {
      router.push("/cars");
    });
  };

  return (
    <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4 shadow-sm lg:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Filters</h2>
        {isPending && <span className="text-xs text-[var(--muted)]">Loading...</span>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {/* Make */}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Make
          </label>
          <select
            value={make}
            onChange={(e) => setMake(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          >
            <option value="">All Makes</option>
            {MAKES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Model */}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Model
          </label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="e.g. Land Cruiser"
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          />
        </div>

        {/* Body Type */}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Body Type
          </label>
          <select
            value={bodyType}
            onChange={(e) => setBodyType(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          >
            <option value="">All Types</option>
            {BODY_TYPES.map((bt) => (
              <option key={bt} value={bt}>
                {bt}
              </option>
            ))}
          </select>
        </div>

        {/* Year Range */}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Year
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
              placeholder="From"
              min="1950"
              max="2030"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
            />
            <input
              type="number"
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value)}
              placeholder="To"
              min="1950"
              max="2030"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>

        {/* Price Range */}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Price (¥)
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              value={priceFrom}
              onChange={(e) => setPriceFrom(e.target.value)}
              placeholder="From"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
            />
            <input
              type="number"
              value={priceTo}
              onChange={(e) => setPriceTo(e.target.value)}
              placeholder="To"
              className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>

        {/* Sort */}
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
            Sort By
          </label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={applyFilters}
          disabled={isPending}
          className="flex-1 rounded-lg bg-[var(--primary)] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-50"
        >
          Apply
        </button>
        <button
          onClick={resetFilters}
          className="rounded-lg border border-[var(--card-border)] px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--accent)]"
        >
          Reset
        </button>
      </div>
    </div>
  );
};

export default CarsFilter;

export default function PortfolioLoading() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری نمونه‌کارها">
      <div className="border-b border-line">
        <div className="container-x py-12 md:py-16">
          <div className="h-4 w-24 animate-pulse rounded bg-paper-3" />
          <div className="mt-6 h-12 w-3/4 animate-pulse rounded bg-paper-3 md:h-16" />
          <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-paper-3" />
        </div>
      </div>
      <div className="container-x section grid gap-8 md:grid-cols-12">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={i % 3 === 0 ? "md:col-span-7" : "md:col-span-5"}>
            <div className="aspect-[16/10] animate-pulse rounded-[4px] bg-paper-3" />
            <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-paper-3" />
            <div className="mt-3 h-7 w-2/3 animate-pulse rounded bg-paper-3" />
          </div>
        ))}
      </div>
    </div>
  );
}

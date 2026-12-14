export function PropertyCardSkeletons() {
  return (
    <>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} aria-hidden="true" className="property-skeleton relative overflow-hidden rounded-sm border bg-white">
          <div className="aspect-[1.9] bg-gray-200" />
          <div className="space-y-3 p-3">
            <div className="h-10 rounded bg-gray-100" />
            <div className="h-3 w-4/5 rounded bg-gray-100" />
            <div className="h-3 w-2/3 rounded bg-gray-100" />
            <div className="h-5 w-1/3 rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </>
  );
}

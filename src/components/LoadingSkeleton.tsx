export function SaladCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-[#E4ECE2] overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-[#EEF3EC]" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-2/3 bg-[#EEF3EC] rounded" />
        <div className="h-5 w-4/5 bg-[#E4ECE2] rounded" />
        <div className="h-3 w-full bg-[#EEF3EC] rounded" />
        <div className="h-3 w-3/4 bg-[#EEF3EC] rounded" />
        <div className="pt-3 border-t border-[#EEF3EC] flex justify-between items-center">
          <div className="h-5 w-16 bg-[#E4ECE2] rounded" />
          <div className="h-8 w-24 bg-[#E4ECE2] rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="animate-pulse border-b border-[#EEF3EC]">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="py-3.5 px-4">
          <div className="h-4 bg-[#EEF3EC] rounded w-full max-w-[140px]" />
        </td>
      ))}
    </tr>
  );
}

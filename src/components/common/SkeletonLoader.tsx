import React from 'react';

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-3 animate-pulse"
        >
          {/* Thumbnail Skeleton */}
          <div className="h-36 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
          
          {/* Text Skeletons */}
          <div className="space-y-2 pt-1">
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4" />
            <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-md w-1/2" />
          </div>

          {/* Bottom Price & Button Skeleton */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-md w-24" />
            <div className="h-7 w-7 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const TableRowsSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 6,
}) => {
  return (
    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 animate-pulse">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx}>
          {Array.from({ length: columns }).map((_, cIdx) => (
            <td key={cIdx} className="py-3 px-3">
              <div
                className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded-md"
                style={{ width: `${60 + ((rIdx + cIdx) % 4) * 10}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
};

export const BalanceLogSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="space-y-2.5 animate-pulse">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="space-y-1.5">
              <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded-md w-32" />
              <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded-md w-24" />
            </div>
          </div>
          <div className="text-right space-y-1.5">
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-20 ml-auto" />
            <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded-md w-14 ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
};

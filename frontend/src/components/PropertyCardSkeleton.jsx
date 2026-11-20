import React from 'react';

export function PropertyCardSkeleton() {
  return (
    <div className="cd flex flex-col gap-3 rounded-2xl p-2 animate-pulse" style={{ cursor: 'default' }}>
      {/* Image Skeleton */}
      <div className="h-52 w-full rounded-xl bg-gray-200" style={{ minHeight: '208px' }}></div>
      {/* Lignes de texte */}
      <div className="flex justify-between items-center" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="h-4 w-2/3 rounded bg-gray-200"></div>
        <div className="h-4 w-10 rounded bg-gray-200"></div>
      </div>
      <div className="h-3 w-1/2 rounded bg-gray-100"></div>
      <div className="h-4 w-1/3 rounded bg-gray-200 mt-1"></div>
    </div>
  );
}

export default PropertyCardSkeleton;

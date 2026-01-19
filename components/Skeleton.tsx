
import React from 'react';

export const ImageSkeleton: React.FC = () => {
  return (
    <div className="w-full aspect-square bg-white/5 animate-pulse rounded-2xl flex flex-col items-center justify-center border border-white/10 gap-4">
      <div className="w-16 h-16 bg-white/10 rounded-full animate-bounce"></div>
      <div className="flex flex-col items-center gap-2">
        <div className="h-4 w-32 bg-white/10 rounded"></div>
        <div className="h-3 w-48 bg-white/10 rounded"></div>
      </div>
    </div>
  );
};

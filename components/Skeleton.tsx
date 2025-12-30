
import React from 'react';

interface SkeletonProps {
  className?: string;
  count?: number;
}

const Skeleton: React.FC<SkeletonProps> = ({ className = '', count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div 
          key={idx} 
          className={`animate-pulse bg-slate-200 rounded-md ${className}`}
        />
      ))}
    </>
  );
};

export default Skeleton;

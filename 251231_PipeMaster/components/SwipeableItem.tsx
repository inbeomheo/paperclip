
import React, { useState, useRef, TouchEvent } from 'react';
import { Trash2, Edit2, ShoppingCart, ArrowRight, X } from 'lucide-react';

interface SwipeableItemProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void; // Action when swiping left (reveals right side)
  onSwipeRight?: () => void; // Action when swiping right (reveals left side)
  leftActionIcon?: React.ReactNode;
  leftActionColor?: string;
  rightActionIcon?: React.ReactNode;
  rightActionColor?: string;
  disabled?: boolean;
}

const SwipeableItem: React.FC<SwipeableItemProps> = ({ 
  children, 
  onSwipeLeft, 
  onSwipeRight,
  leftActionIcon = <Edit2 size={20} />,
  leftActionColor = 'bg-blue-500',
  rightActionIcon = <Trash2 size={20} />,
  rightActionColor = 'bg-red-500',
  disabled = false
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const startX = useRef<number>(0);
  const currentX = useRef<number>(0);
  const itemRef = useRef<HTMLDivElement>(null);

  // Threshold to trigger action (percentage of width)
  const TRIGGER_THRESHOLD = 0.3;
  // Max swipe distance
  const MAX_SWIPE = 150;

  const handleTouchStart = (e: TouchEvent) => {
    if (disabled) return;
    startX.current = e.touches[0].clientX;
    currentX.current = startX.current;
    setIsSwiping(true);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isSwiping || disabled) return;
    
    const x = e.touches[0].clientX;
    const diff = x - startX.current;
    
    // Only allow swipe in directions that have handlers
    if ((diff > 0 && !onSwipeRight) || (diff < 0 && !onSwipeLeft)) {
        return;
    }

    // Dampening effect as we swipe further
    const dampenedDiff = diff > 0 
      ? Math.min(diff, MAX_SWIPE) 
      : Math.max(diff, -MAX_SWIPE);

    setOffsetX(dampenedDiff);
  };

  const handleTouchEnd = () => {
    if (!isSwiping || disabled) return;
    
    const containerWidth = itemRef.current?.offsetWidth || 300;
    const threshold = containerWidth * TRIGGER_THRESHOLD;

    if (offsetX > threshold && onSwipeRight) {
      // Swiped Right (revealed Left action)
      onSwipeRight();
      // Reset immediately or animate out? For now reset.
    } else if (offsetX < -threshold && onSwipeLeft) {
      // Swiped Left (revealed Right action)
      onSwipeLeft();
    }

    // Reset position
    setOffsetX(0);
    setIsSwiping(false);
  };

  // Prevent click propagation if swiping occurred
  const handleClickCapture = (e: React.MouseEvent) => {
      if (Math.abs(offsetX) > 5) {
          e.stopPropagation();
          e.preventDefault();
      }
  };

  return (
    <div className="relative overflow-hidden rounded-xl mb-3 select-none touch-pan-y" ref={itemRef}>
      {/* Background Actions */}
      <div className="absolute inset-0 flex justify-between items-center">
        {/* Left Action Background (Revealed when swiping right) */}
        <div 
            className={`flex items-center justify-start pl-6 w-full h-full ${leftActionColor} text-white transition-opacity duration-200`}
            style={{ opacity: offsetX > 0 ? 1 : 0 }}
        >
            <div className={`transform transition-transform duration-200 ${offsetX > 50 ? 'scale-110' : 'scale-100'}`}>
                {leftActionIcon}
            </div>
        </div>
        
        {/* Right Action Background (Revealed when swiping left) */}
        <div 
            className={`absolute inset-0 flex items-center justify-end pr-6 w-full h-full ${rightActionColor} text-white transition-opacity duration-200`}
            style={{ opacity: offsetX < 0 ? 1 : 0 }}
        >
            <div className={`transform transition-transform duration-200 ${offsetX < -50 ? 'scale-110' : 'scale-100'}`}>
                {rightActionIcon}
            </div>
        </div>
      </div>

      {/* Foreground Content */}
      <div 
        className="relative bg-white transition-transform duration-200 ease-out"
        style={{ transform: `translateX(${offsetX}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClickCapture={handleClickCapture}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeableItem;

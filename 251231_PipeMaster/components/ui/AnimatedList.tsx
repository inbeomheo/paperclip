/**
 * AnimatedList - motion 기반 리스트 애니메이션 래퍼
 * 아이템 추가/제거 시 부드러운 전환
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface AnimatedListProps {
  children: React.ReactNode;
  className?: string;
}

export const AnimatedListItem: React.FC<{
  children: React.ReactNode;
  className?: string;
  layoutId?: string;
}> = ({ children, className, layoutId }) => (
  <motion.div
    layout
    layoutId={layoutId}
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.2, ease: 'easeOut' }}
    className={className}
  >
    {children}
  </motion.div>
);

const AnimatedList: React.FC<AnimatedListProps> = ({ children, className }) => (
  <AnimatePresence mode="popLayout">
    <div className={className}>
      {children}
    </div>
  </AnimatePresence>
);

export default AnimatedList;

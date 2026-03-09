import React from 'react';

interface HighlightTextProps {
  text: string;
  term: string;
}

const HighlightText: React.FC<HighlightTextProps> = ({ text, term }) => {
  if (!term.trim()) return <>{text}</>;

  const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escapedTerm})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="bg-brand-100 dark:bg-brand-500/30 text-inherit px-0.5 rounded-[1px]">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
};

export default HighlightText;

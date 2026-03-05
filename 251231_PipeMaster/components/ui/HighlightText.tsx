import React from 'react';

const HighlightText = ({ text, term }: { text: string; term: string }) => {
    if (!term.trim()) return <>{text}</>;
    const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
        <>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <span key={i} className="bg-yellow-300 text-black px-0.5 rounded-[1px]">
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

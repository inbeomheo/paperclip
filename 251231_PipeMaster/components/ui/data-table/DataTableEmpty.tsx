/**
 * DataTableEmpty - 빈 상태 메시지 컴포넌트
 */

import React from 'react';
import { Package } from 'lucide-react';
import type { ReactNode } from 'react';

interface DataTableEmptyProps {
    colSpan: number;
    message?: string;
    icon?: ReactNode;
}

const DataTableEmpty: React.FC<DataTableEmptyProps> = ({
    colSpan,
    message = '데이터가 없습니다',
    icon,
}) => {
    return (
        <tbody>
            <tr>
                <td colSpan={colSpan}>
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="bg-slate-50 dark:bg-slate-700/50 p-6 rounded-full mb-4 shadow-sm">
                            {icon || <Package size={48} className="text-slate-300 dark:text-slate-500" strokeWidth={1} />}
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                            {message}
                        </h3>
                    </div>
                </td>
            </tr>
        </tbody>
    );
};

export default React.memo(DataTableEmpty);

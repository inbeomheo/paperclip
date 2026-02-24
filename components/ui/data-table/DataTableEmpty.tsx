/**
 * DataTableEmpty - 빈 상태 표시
 * EmptyState를 테이블 내부에 colSpan으로 래핑
 */

import React from 'react';
import EmptyState from '../EmptyState';

interface DataTableEmptyProps {
  colSpan: number;
  icon?: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export const DataTableEmpty: React.FC<DataTableEmptyProps> = ({
  colSpan,
  icon,
  title,
  description,
  action,
}) => {
  return (
    <tbody>
      <tr>
        <td colSpan={colSpan}>
          <EmptyState
            icon={icon as any}
            title={title}
            description={description}
            action={action}
            size="md"
          />
        </td>
      </tr>
    </tbody>
  );
};

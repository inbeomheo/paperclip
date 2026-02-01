"use client";

import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useConcepts } from "@/hooks";
import { DOMAINS, CONCEPT_STATUS } from "@/lib/constants";
import type { ConceptStatus } from "@/types";

const DOMAIN_COLORS = [
  "#3b82f6", // blue
  "#10b981", // green
  "#f59e0b", // amber
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#6b7280", // gray
];

const STATUS_COLORS = {
  seedling: "#22c55e",
  growing: "#f59e0b",
  evergreen: "#3b82f6",
};

export function DomainChart() {
  const { data: concepts } = useConcepts();

  const domainData = useMemo(() => {
    const counts = new Map<string, number>();

    concepts?.forEach((concept) => {
      const domain = concept.domain || "other";
      counts.set(domain, (counts.get(domain) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([key, value]) => {
        const domainInfo = DOMAINS.find((d) => d.value === key);
        return {
          name: domainInfo?.label || "기타",
          value,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [concepts]);

  const statusData = useMemo(() => {
    const counts: Record<ConceptStatus, number> = {
      seedling: 0,
      growing: 0,
      evergreen: 0,
    };

    concepts?.forEach((concept) => {
      const status = concept.status as ConceptStatus;
      if (status in counts) {
        counts[status]++;
      }
    });

    return Object.entries(counts).map(([key, value]) => ({
      name: CONCEPT_STATUS[key as ConceptStatus].label,
      value,
      status: key as ConceptStatus,
    }));
  }, [concepts]);

  if (!concepts || concepts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">개념 분포</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500 text-center py-8">
            개념을 추가하면 분포를 볼 수 있습니다.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 도메인별 분포 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">도메인별 분포</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 min-h-[192px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={150}>
              <PieChart>
                <Pie
                  data={domainData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {domainData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={DOMAIN_COLORS[index % DOMAIN_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                  }}
                />
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  iconSize={10}
                  wrapperStyle={{ fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 상태별 분포 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">성장 단계별 분포</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 min-h-[192px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={150}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {statusData.map((entry) => (
                    <Cell
                      key={`cell-${entry.status}`}
                      fill={STATUS_COLORS[entry.status]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                  }}
                />
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  iconSize={10}
                  wrapperStyle={{ fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

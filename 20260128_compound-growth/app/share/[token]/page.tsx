"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Eye,
  Link2,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MarkdownPreview } from "@/components/editor";
import { CONCEPT_STATUS, RELATION_TYPES } from "@/lib/constants";
import type { ConceptStatus, RelationType } from "@/types";

interface SharedConcept {
  id: string;
  title: string;
  description: string | null;
  definitionL5: string | null;
  type: string;
  status: string;
  domain: string | null;
  createdAt: string;
}

interface SharedRelation {
  id: string;
  relationType: string;
  relatedTitle: string | null;
}

interface SharedData {
  type: "concept" | "link";
  concept?: SharedConcept;
  relations?: SharedRelation[];
  viewCount: number;
}

export default function SharePage() {
  const params = useParams();
  const token = params.token as string;

  const [data, setData] = useState<SharedData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/share/${token}`);

        if (!response.ok) {
          const errorData = await response.json();
          setError(errorData.error || "공유 콘텐츠를 불러올 수 없습니다.");
          return;
        }

        const result = await response.json();
        setData(result);
      } catch (err) {
        console.error(err);
        setError("네트워크 오류가 발생했습니다.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [token]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              접근할 수 없음
            </h2>
            <p className="text-gray-500 dark:text-gray-400">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data?.concept) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-500">공유된 콘텐츠가 없습니다.</p>
      </div>
    );
  }

  const { concept, relations, viewCount } = data;
  const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-3xl mx-auto px-4">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <Link2 className="h-4 w-4" />
            공유된 개념
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {viewCount}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={handleCopyLink}>
            {copied ? (
              <>
                <Check className="h-4 w-4 mr-1" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 mr-1" />
                링크 복사
              </>
            )}
          </Button>
        </div>

        {/* 메인 카드 */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{concept.title}</CardTitle>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className={statusInfo?.bgColor}>
                    {statusInfo?.label || concept.status}
                  </Badge>
                  {concept.domain && (
                    <Badge variant="outline">{concept.domain}</Badge>
                  )}
                  <span className="text-sm text-gray-500">{concept.type}</span>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* 파인만 설명 */}
            {concept.definitionL5 && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
                  5살도 이해할 수 있게
                </h3>
                <p className="text-gray-700 dark:text-gray-300">
                  {concept.definitionL5}
                </p>
              </div>
            )}

            {/* 설명 */}
            {concept.description && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  설명
                </h3>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <MarkdownPreview content={concept.description} />
                </div>
              </div>
            )}

            {/* 연결된 개념 */}
            {relations && relations.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  연결된 개념
                </h3>
                <div className="space-y-2">
                  {relations.map((rel) => (
                    <div
                      key={rel.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span className="text-gray-500">
                        {RELATION_TYPES[rel.relationType as RelationType]?.label ||
                          rel.relationType}
                      </span>
                      <span className="font-medium">
                        {rel.relatedTitle || "알 수 없음"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 앱 홍보 */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            나만의 지식 그래프를 만들어보세요
          </p>
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center justify-center rounded-lg font-medium transition-colors h-10 px-4 text-sm border border-gray-300 bg-transparent hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-gray-300"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            복리 성장 시작하기
          </a>
        </div>
      </div>
    </div>
  );
}

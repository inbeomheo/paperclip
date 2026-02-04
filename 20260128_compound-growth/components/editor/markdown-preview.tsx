"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useTheme } from "next-themes";
import { WikiLinkText } from "@/components/ui/wiki-link-text";
import { cn } from "@/lib/utils";

interface MarkdownPreviewProps {
  content: string;
  className?: string;
}

export function MarkdownPreview({ content, className }: MarkdownPreviewProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // [[wiki-link]] 패턴 처리
  const processWikiLinks = (text: string): React.ReactNode[] => {
    const parts = text.split(/(\[\[.*?\]\])/g);
    return parts.map((part, index) => {
      if (part.startsWith("[[") && part.endsWith("]]")) {
        const linkText = part.slice(2, -2);
        return <WikiLinkText key={index} text={`[[${linkText}]]`} />;
      }
      return part;
    });
  };

  return (
    <div className={cn(
      "prose prose-sm dark:prose-invert max-w-none",
      "prose-headings:text-gray-900 dark:prose-headings:text-gray-100",
      "prose-p:text-gray-700 dark:prose-p:text-gray-300",
      "prose-a:text-blue-600 dark:prose-a:text-blue-400",
      "prose-code:text-pink-600 dark:prose-code:text-pink-400",
      "prose-code:bg-gray-100 dark:prose-code:bg-gray-800",
      "prose-code:px-1 prose-code:py-0.5 prose-code:rounded",
      "prose-code:before:content-none prose-code:after:content-none",
      "prose-pre:bg-transparent prose-pre:p-0",
      "prose-blockquote:border-blue-500 dark:prose-blockquote:border-blue-400",
      "prose-blockquote:bg-blue-50 dark:prose-blockquote:bg-blue-950/30",
      "prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r",
      "prose-li:marker:text-gray-400 dark:prose-li:marker:text-gray-500",
      "prose-table:border prose-table:border-gray-300 dark:prose-table:border-gray-600",
      "prose-th:border prose-th:border-gray-300 dark:prose-th:border-gray-600 prose-th:px-3 prose-th:py-2 prose-th:bg-gray-100 dark:prose-th:bg-gray-800",
      "prose-td:border prose-td:border-gray-300 dark:prose-td:border-gray-600 prose-td:px-3 prose-td:py-2",
      className
    )}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 코드 블록 (syntax highlighting)
          code(props) {
            const { children, className: codeClassName, ...rest } = props;
            const match = /language-(\w+)/.exec(codeClassName || "");
            const language = match ? match[1] : "";
            const codeString = String(children).replace(/\n$/, "");

            // 인라인 코드 vs 블록 코드 구분
            const isInline = !codeClassName && !codeString.includes("\n");

            if (isInline) {
              return (
                <code className={codeClassName} {...rest}>
                  {children}
                </code>
              );
            }

            return (
              <SyntaxHighlighter
                style={isDark ? oneDark : oneLight}
                language={language || "text"}
                PreTag="div"
                customStyle={{
                  margin: 0,
                  borderRadius: "0.5rem",
                  fontSize: "0.875rem",
                }}
              >
                {codeString}
              </SyntaxHighlighter>
            );
          },
          // 체크리스트 스타일
          li(props) {
            const { children, className: liClassName, ...rest } = props;

            // GFM 체크리스트 감지
            if (liClassName?.includes("task-list-item")) {
              return (
                <li className={cn(liClassName, "list-none")} {...rest}>
                  {children}
                </li>
              );
            }

            return <li className={liClassName} {...rest}>{children}</li>;
          },
          // [[wiki-link]] 처리를 위한 텍스트 변환
          p(props) {
            const { children, ...rest } = props;
            if (typeof children === "string") {
              return <p {...rest}>{processWikiLinks(children)}</p>;
            }
            return <p {...rest}>{children}</p>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

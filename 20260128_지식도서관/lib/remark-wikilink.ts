import { visit } from "unist-util-visit"
import type { Plugin } from "unified"
import type { Text, Link, Parent } from "mdast"

/**
 * Remark 플러그인: [[개념명]] 패턴을 링크로 변환
 *
 * [[React]] → [React](/concepts/search?q=React)
 */
export const remarkWikiLink: Plugin = () => {
  return (tree) => {
    visit(tree, "text", (node: Text, index, parent: Parent | undefined) => {
      if (!parent || index === undefined) return

      const wikiLinkPattern = /\[\[([^\]]+)\]\]/g
      const value = node.value
      let match
      const children: (Text | Link)[] = []
      let lastIndex = 0

      while ((match = wikiLinkPattern.exec(value)) !== null) {
        // 매치 전 텍스트
        if (match.index > lastIndex) {
          children.push({
            type: "text",
            value: value.slice(lastIndex, match.index),
          })
        }

        // WikiLink를 마크다운 링크로 변환
        const title = match[1]
        children.push({
          type: "link",
          url: `/concepts/search?q=${encodeURIComponent(title)}&wikilink=true`,
          data: {
            hProperties: {
              className: "wikilink",
              "data-wikilink": title,
            },
          },
          children: [{ type: "text", value: title }],
        } as Link)

        lastIndex = match.index + match[0].length
      }

      // 남은 텍스트
      if (lastIndex < value.length) {
        children.push({
          type: "text",
          value: value.slice(lastIndex),
        })
      }

      // 변환된 노드가 있으면 교체
      if (children.length > 0 && lastIndex > 0) {
        ;(parent.children as (Text | Link)[]).splice(index, 1, ...children)
      }
    })
  }
}

"use client"

import { useState, useEffect } from "react"
import { X, Plus } from "lucide-react"
import { Button } from "./button"

interface Tag {
  id: string
  name: string
  color: string
}

interface TagInputProps {
  selectedTags: Tag[]
  onTagsChange: (tags: Tag[]) => void
}

export function TagInput({ selectedTags, onTagsChange }: TagInputProps) {
  const [tags, setTags] = useState<Tag[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    fetch("/api/tags")
      .then((res) => res.json())
      .then(setTags)
      .catch(console.error)
  }, [])

  const addTag = async (tagName: string) => {
    const existingTag = tags.find(
      (t) => t.name.toLowerCase() === tagName.toLowerCase()
    )

    if (existingTag) {
      if (!selectedTags.find((t) => t.id === existingTag.id)) {
        onTagsChange([...selectedTags, existingTag])
      }
    } else {
      // 새 태그 생성
      try {
        const res = await fetch("/api/tags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: tagName }),
        })
        if (res.ok) {
          const newTag = await res.json()
          setTags([...tags, newTag])
          onTagsChange([...selectedTags, newTag])
        }
      } catch (error) {
        console.error("Failed to create tag:", error)
      }
    }
    setInputValue("")
    setIsOpen(false)
  }

  const removeTag = (tagId: string) => {
    onTagsChange(selectedTags.filter((t) => t.id !== tagId))
  }

  const filteredTags = tags.filter(
    (tag) =>
      tag.name.toLowerCase().includes(inputValue.toLowerCase()) &&
      !selectedTags.find((t) => t.id === tag.id)
  )

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {selectedTags.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full"
            style={{ backgroundColor: tag.color + "20", color: tag.color }}
          >
            {tag.name}
            <button
              type="button"
              onClick={() => removeTag(tag.id)}
              className="hover:bg-black/10 rounded-full p-0.5"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="relative">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && inputValue.trim()) {
              e.preventDefault()
              addTag(inputValue.trim())
            }
          }}
          placeholder="태그 추가... (Enter로 생성)"
          className="w-full h-9 px-3 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
        />

        {isOpen && (filteredTags.length > 0 || inputValue) && (
          <div className="absolute z-10 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-auto">
            {filteredTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => {
                  onTagsChange([...selectedTags, tag])
                  setInputValue("")
                  setIsOpen(false)
                }}
                className="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: tag.color }}
                />
                {tag.name}
              </button>
            ))}
            {inputValue && !tags.find((t) => t.name.toLowerCase() === inputValue.toLowerCase()) && (
              <button
                type="button"
                onClick={() => addTag(inputValue.trim())}
                className="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2 text-primary"
              >
                <Plus className="h-4 w-4" />
                &quot;{inputValue}&quot; 태그 생성
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

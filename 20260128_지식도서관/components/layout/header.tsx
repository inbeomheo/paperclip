"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme"

export function Header() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/concepts?search=${encodeURIComponent(searchQuery)}`)
    }
  }

  const openCommandPalette = () => {
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      ctrlKey: true,
    })
    document.dispatchEvent(event)
  }

  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-6">
      {/* 검색 */}
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="개념 검색... (⌘K)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClick={openCommandPalette}
            className="h-9 w-64 rounded-lg border bg-background pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
            readOnly
          />
        </div>
      </form>

      {/* 액션 버튼 */}
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Button
          onClick={() => router.push("/concepts/new")}
          size="sm"
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          새 개념
        </Button>
      </div>
    </header>
  )
}

"use client"

import { useState, useRef } from "react"
import { Download, Upload, Loader2, CheckCircle, AlertCircle, FileText, Globe, ExternalLink, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AnkiSettings } from "@/components/settings/anki-settings"

interface ImportStats {
  tagsCreated: number
  conceptsCreated: number
  relationsCreated: number
  dailyNotesCreated: number
  skipped: number
}

export default function SettingsPage() {
  const [isExportingJson, setIsExportingJson] = useState(false)
  const [isExportingMarkdown, setIsExportingMarkdown] = useState(false)
  const [isExportingGarden, setIsExportingGarden] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [importResult, setImportResult] = useState<{
    success: boolean
    message: string
    stats?: ImportStats
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 가든 설정
  const [gardenTitle, setGardenTitle] = useState("나의 디지털 가든")
  const [gardenDescription, setGardenDescription] = useState("")
  const [gardenAuthor, setGardenAuthor] = useState("")

  const handleExportJson = async () => {
    setIsExportingJson(true)
    try {
      const res = await fetch("/api/export?format=json")
      if (!res.ok) throw new Error("내보내기 실패")

      // 서버에서 파일로 반환하므로 Blob으로 처리
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `compound-growth-backup-${new Date().toISOString().split("T")[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Export failed:", error)
      alert("JSON 내보내기에 실패했습니다.")
    } finally {
      setIsExportingJson(false)
    }
  }

  const handleExportMarkdown = async () => {
    setIsExportingMarkdown(true)
    try {
      const res = await fetch("/api/export?format=markdown")
      if (!res.ok) throw new Error("내보내기 실패")

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `compound-growth-export-${new Date().toISOString().split("T")[0]}.md`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Export failed:", error)
      alert("Markdown 내보내기에 실패했습니다.")
    } finally {
      setIsExportingMarkdown(false)
    }
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleExportGarden = async () => {
    setIsExportingGarden(true)
    try {
      const params = new URLSearchParams()
      if (gardenTitle) params.set("title", gardenTitle)
      if (gardenDescription) params.set("description", gardenDescription)
      if (gardenAuthor) params.set("author", gardenAuthor)

      const res = await fetch(`/api/garden/export?${params.toString()}`)
      if (!res.ok) throw new Error("내보내기 실패")

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `digital-garden-${new Date().toISOString().split("T")[0]}.zip`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Garden export failed:", error)
      alert("디지털 가든 내보내기에 실패했습니다.")
    } finally {
      setIsExportingGarden(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    setImportResult(null)

    try {
      const text = await file.text()
      const data = JSON.parse(text)

      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await res.json()

      if (!res.ok) {
        throw new Error(result.error || "가져오기 실패")
      }

      setImportResult({
        success: true,
        message: result.message,
        stats: result.stats,
      })
    } catch (error: any) {
      console.error("Import failed:", error)
      setImportResult({
        success: false,
        message: error.message || "가져오기에 실패했습니다.",
      })
    } finally {
      setIsImporting(false)
      // 파일 입력 초기화
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">설정</h1>
        <p className="text-muted-foreground">앱 설정을 관리합니다</p>
      </div>

      <div className="space-y-6">
        {/* 데이터 관리 */}
        <Card>
          <CardHeader>
            <CardTitle>데이터 관리</CardTitle>
            <CardDescription>
              데이터를 백업하거나 다른 기기에서 가져올 수 있습니다
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* JSON 내보내기 */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium">JSON 내보내기</h3>
                <p className="text-sm text-muted-foreground">
                  모든 데이터를 JSON 파일로 저장 (가져오기 가능)
                </p>
              </div>
              <Button onClick={handleExportJson} disabled={isExportingJson}>
                {isExportingJson ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    내보내는 중...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    JSON 내보내기
                  </>
                )}
              </Button>
            </div>

            {/* Markdown 내보내기 */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium">Markdown 내보내기</h3>
                <p className="text-sm text-muted-foreground">
                  읽기 좋은 Markdown 문서로 저장
                </p>
              </div>
              <Button variant="outline" onClick={handleExportMarkdown} disabled={isExportingMarkdown}>
                {isExportingMarkdown ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    내보내는 중...
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4 mr-2" />
                    Markdown 내보내기
                  </>
                )}
              </Button>
            </div>

            {/* 가져오기 */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-medium">데이터 가져오기</h3>
                <p className="text-sm text-muted-foreground">
                  백업 파일에서 데이터를 복원 (중복은 건너뜀)
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={handleImportClick}
                  disabled={isImporting}
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      가져오는 중...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      가져오기
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* 가져오기 결과 */}
            {importResult && (
              <div
                className={`p-4 rounded-lg ${
                  importResult.success
                    ? "bg-green-500/10 border border-green-500/20"
                    : "bg-red-500/10 border border-red-500/20"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  {importResult.success ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  )}
                  <span className="font-medium">{importResult.message}</span>
                </div>
                {importResult.stats && (
                  <div className="text-sm text-muted-foreground grid grid-cols-2 gap-2 mt-2">
                    <div>태그 생성: {importResult.stats.tagsCreated}개</div>
                    <div>개념 생성: {importResult.stats.conceptsCreated}개</div>
                    <div>관계 생성: {importResult.stats.relationsCreated}개</div>
                    <div>일간 노트 생성: {importResult.stats.dailyNotesCreated}개</div>
                    <div className="col-span-2">건너뜀 (중복): {importResult.stats.skipped}개</div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 디지털 가든 내보내기 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              디지털 가든
            </CardTitle>
            <CardDescription>
              개념들을 정적 HTML 웹사이트로 내보내 GitHub Pages 등에 배포할 수 있습니다
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 가든 설정 */}
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="garden-title">가든 제목</Label>
                <Input
                  id="garden-title"
                  value={gardenTitle}
                  onChange={(e) => setGardenTitle(e.target.value)}
                  placeholder="나의 디지털 가든"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="garden-description">설명 (선택)</Label>
                <Input
                  id="garden-description"
                  value={gardenDescription}
                  onChange={(e) => setGardenDescription(e.target.value)}
                  placeholder="개인 지식 관리 시스템"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="garden-author">저자 (선택)</Label>
                <Input
                  id="garden-author"
                  value={gardenAuthor}
                  onChange={(e) => setGardenAuthor(e.target.value)}
                  placeholder="이름"
                />
              </div>
            </div>

            {/* 내보내기 버튼 */}
            <div className="flex items-center justify-between p-4 border rounded-lg bg-secondary/30">
              <div>
                <h3 className="font-medium">정적 사이트 내보내기</h3>
                <p className="text-sm text-muted-foreground">
                  모든 개념을 HTML 파일로 생성하여 ZIP으로 다운로드
                </p>
              </div>
              <Button onClick={handleExportGarden} disabled={isExportingGarden}>
                {isExportingGarden ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    생성 중...
                  </>
                ) : (
                  <>
                    <Globe className="h-4 w-4 mr-2" />
                    가든 내보내기
                  </>
                )}
              </Button>
            </div>

            {/* 배포 가이드 */}
            <div className="p-4 border rounded-lg bg-blue-500/5 border-blue-500/20">
              <h4 className="font-medium text-sm mb-2">배포 방법</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li className="flex items-center gap-1">
                  1. ZIP 파일을 다운로드하고 압축 해제
                </li>
                <li className="flex items-center gap-1">
                  2. GitHub에 새 저장소 생성 후 파일 업로드
                </li>
                <li className="flex items-center gap-1">
                  3. Settings &gt; Pages에서 배포 활성화
                </li>
              </ul>
              <div className="mt-3 flex gap-2">
                <a
                  href="https://pages.github.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-sm text-blue-500 hover:underline"
                >
                  GitHub Pages 가이드
                  <ExternalLink className="h-3 w-3 ml-1" />
                </a>
                <a
                  href="https://www.netlify.com/blog/2016/10/27/a-step-by-step-guide-deploying-a-static-site-or-single-page-app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-sm text-blue-500 hover:underline"
                >
                  Netlify 가이드
                  <ExternalLink className="h-3 w-3 ml-1" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Anki 연동 */}
        <AnkiSettings />

        {/* 협업 기능 (Coming Soon) */}
        <Card className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-purple-500/5" />
          <CardHeader className="relative">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              협업
              <span className="text-xs font-normal bg-violet-500/20 text-violet-400 px-2 py-0.5 rounded-full">
                Coming Soon
              </span>
            </CardTitle>
            <CardDescription>
              팀원들과 함께 지식을 구축하고 공유하세요
            </CardDescription>
          </CardHeader>
          <CardContent className="relative space-y-4">
            <div className="grid gap-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                <div className="h-8 w-8 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <Users className="h-4 w-4 text-violet-400" />
                </div>
                <div>
                  <p className="font-medium text-foreground">워크스페이스</p>
                  <p className="text-xs">팀별 독립적인 지식 공간 생성</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                <div className="h-8 w-8 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <svg className="h-4 w-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-foreground">역할 기반 권한</p>
                  <p className="text-xs">Owner, Admin, Member, Viewer 역할 지원</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                <div className="h-8 w-8 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <svg className="h-4 w-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-foreground">실시간 동기화</p>
                  <p className="text-xs">팀원들과 실시간으로 지식 그래프 공유</p>
                </div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/20 text-sm">
              <p className="text-violet-300">
                협업 기능은 향후 NextAuth.js 또는 Supabase Auth 연동과 함께 제공될 예정입니다.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 데이터베이스 정보 */}
        <Card>
          <CardHeader>
            <CardTitle>데이터베이스</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              SQLite 데이터베이스를 사용합니다.
              <code className="bg-secondary px-1 rounded mx-1">.env</code> 파일에
              DATABASE_URL을 설정하세요.
            </p>
            <div className="bg-secondary p-3 rounded-md">
              <code className="text-sm">
                DATABASE_URL=&quot;file:./dev.db&quot;
              </code>
            </div>
          </CardContent>
        </Card>

        {/* 버전 정보 */}
        <Card>
          <CardHeader>
            <CardTitle>버전 정보</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">앱 버전</dt>
                <dd className="font-mono">0.2.0</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Next.js</dt>
                <dd className="font-mono">14.x</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">React Flow</dt>
                <dd className="font-mono">12.x</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* 기능 목록 */}
        <Card>
          <CardHeader>
            <CardTitle>구현된 기능</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>개념 노트 CRUD (마크다운 지원)</li>
              <li>태그 시스템</li>
              <li>개념 간 연결 관리</li>
              <li>지식 그래프 시각화</li>
              <li>일간 노트 & 플라이휠 체크</li>
              <li>대시보드 통계</li>
              <li>전역 검색 (Ctrl+K)</li>
              <li>다크/라이트 모드</li>
              <li>데이터 내보내기/가져오기</li>
              <li>디지털 가든 정적 사이트 내보내기</li>
              <li>Anki 플래시카드 연동</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

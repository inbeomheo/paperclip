import type { ConceptStatus, RelationType } from "@/types";

// 개념 상태
export const CONCEPT_STATUS: Record<
  ConceptStatus,
  { label: string; color: string; bgColor: string; textColor: string }
> = {
  seedling: {
    label: "씨앗",
    color: "green",
    bgColor: "bg-green-100",
    textColor: "text-green-800",
  },
  growing: {
    label: "성장 중",
    color: "amber",
    bgColor: "bg-amber-100",
    textColor: "text-amber-800",
  },
  evergreen: {
    label: "상록수",
    color: "blue",
    bgColor: "bg-blue-100",
    textColor: "text-blue-800",
  },
};

// 관계 타입
export const RELATION_TYPES: Record<RelationType, { label: string; color: string }> = {
  "is-a": { label: "~의 일종", color: "#3b82f6" },
  "has-part": { label: "~를 포함", color: "#10b981" },
  causes: { label: "~를 유발", color: "#f59e0b" },
  "analogous-to": { label: "~와 유사", color: "#8b5cf6" },
};

// 플라이휠 6단계
export const FLYWHEEL_STEPS = [
  { key: "curiosity" as const, label: "호기심", icon: "Sparkles", description: "새로운 것에 대한 궁금증" },
  { key: "learning" as const, label: "학습", icon: "BookOpen", description: "지식 습득 및 이해" },
  { key: "building" as const, label: "구축", icon: "Hammer", description: "배운 것을 적용" },
  { key: "sharing" as const, label: "공유", icon: "Share2", description: "다른 사람과 나눔" },
  { key: "feedback" as const, label: "피드백", icon: "MessageCircle", description: "반응과 의견 수집" },
  { key: "compounding" as const, label: "복리", icon: "TrendingUp", description: "지식의 복리 성장" },
];

// 소크라테스 5단계 질문
export const SOCRATES_QUESTIONS = [
  {
    key: "what" as const,
    label: "WHAT",
    question: "이것은 무엇인가요?",
    hint: "핵심 정의와 특징을 설명해보세요.",
  },
  {
    key: "how" as const,
    label: "HOW",
    question: "어떻게 작동하나요?",
    hint: "메커니즘과 프로세스를 설명해보세요.",
  },
  {
    key: "why" as const,
    label: "WHY",
    question: "왜 존재하나요?",
    hint: "목적과 필요성을 설명해보세요.",
  },
  {
    key: "whatIf" as const,
    label: "WHAT IF",
    question: "만약 ~라면?",
    hint: "가정과 시나리오를 탐구해보세요.",
  },
  {
    key: "soWhat" as const,
    label: "SO WHAT",
    question: "그래서 무엇을 의미하나요?",
    hint: "실제 적용과 의미를 정리해보세요.",
  },
];

// 개념 타입
export const CONCEPT_TYPES = [
  { value: "concept", label: "개념" },
  { value: "principle", label: "원칙" },
  { value: "framework", label: "프레임워크" },
  { value: "model", label: "모델" },
  { value: "technique", label: "기법" },
];

// 도메인
export const DOMAINS = [
  { value: "programming", label: "프로그래밍" },
  { value: "design", label: "디자인" },
  { value: "business", label: "비즈니스" },
  { value: "psychology", label: "심리학" },
  { value: "philosophy", label: "철학" },
  { value: "science", label: "과학" },
  { value: "other", label: "기타" },
];

// 개념 템플릿
export const CONCEPT_TEMPLATES = [
  {
    id: "blank",
    name: "빈 개념",
    icon: "FileText",
    description: "처음부터 시작하세요",
    template: {
      title: "",
      description: "",
      definitionL5: "",
      type: "concept",
      domain: "",
    },
  },
  {
    id: "book-note",
    name: "독서 노트",
    icon: "BookOpen",
    description: "책에서 배운 개념 정리",
    template: {
      title: "",
      description: "📖 출처:\n\n💡 핵심 내용:\n\n🔗 관련 개념:\n\n✍️ 나의 생각:",
      definitionL5: "",
      type: "concept",
      domain: "",
    },
  },
  {
    id: "problem-solution",
    name: "문제 해결",
    icon: "Lightbulb",
    description: "문제와 해결책 기록",
    template: {
      title: "",
      description: "🔴 문제:\n\n✅ 해결책:\n\n💡 배운 점:\n\n⚠️ 주의사항:",
      definitionL5: "",
      type: "technique",
      domain: "programming",
    },
  },
  {
    id: "mental-model",
    name: "멘탈 모델",
    icon: "Brain",
    description: "사고 프레임워크 정리",
    template: {
      title: "",
      description: "📌 정의:\n\n🎯 적용 상황:\n\n⚡ 핵심 원리:\n\n📝 실제 사례:",
      definitionL5: "",
      type: "model",
      domain: "psychology",
    },
  },
  {
    id: "design-pattern",
    name: "디자인 패턴",
    icon: "Layers",
    description: "코드 패턴 문서화",
    template: {
      title: "",
      description: "🎯 목적:\n\n📐 구조:\n\n💻 예시 코드:\n\n✅ 장점:\n\n❌ 단점:",
      definitionL5: "",
      type: "framework",
      domain: "programming",
    },
  },
  {
    id: "principle",
    name: "원칙",
    icon: "Scale",
    description: "핵심 원칙 정리",
    template: {
      title: "",
      description: "📌 원칙 설명:\n\n🎯 왜 중요한가:\n\n⚡ 적용 방법:\n\n📝 실제 사례:",
      definitionL5: "",
      type: "principle",
      domain: "",
    },
  },
];

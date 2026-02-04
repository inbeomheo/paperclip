import type { Concept, ConceptStatus } from "@/types";

/**
 * 성숙도 승격 기준
 */
export const MATURITY_CRITERIA = {
  // seedling -> growing
  toGrowing: {
    minRelations: 3,       // 최소 연결 3개
    minFlashcardReviews: 5, // 플래시카드 복습 5회 이상
    minDescriptionLength: 50, // 설명 50자 이상
  },
  // growing -> evergreen
  toEvergreen: {
    minRelations: 5,           // 최소 연결 5개
    socratesComplete: true,    // 소크라테스 5단계 완료
    minFlashcardMastery: 0.7,  // 플래시카드 숙련도 70% 이상
    minDescriptionLength: 200, // 설명 200자 이상
  },
};

/**
 * 성숙도 체크 결과
 */
export interface MaturityCheckResult {
  currentStatus: ConceptStatus;
  suggestedStatus: ConceptStatus | null;
  canPromote: boolean;
  progress: {
    label: string;
    current: number;
    required: number;
    met: boolean;
  }[];
  score: number; // 0-100
}

/**
 * 개념의 성숙도를 체크
 */
export function checkConceptMaturity(
  concept: Concept,
  relationCount: number,
  flashcardData: {
    totalReviews: number;
    masteredCount: number;
    totalCount: number;
  },
  socratesComplete: boolean
): MaturityCheckResult {
  const currentStatus = concept.status as ConceptStatus;
  const descriptionLength = (concept.description?.length || 0) + (concept.definitionL5?.length || 0);

  // seedling인 경우 growing으로의 승격 체크
  if (currentStatus === "seedling") {
    const criteria = MATURITY_CRITERIA.toGrowing;
    const progress = [
      {
        label: "연결된 개념",
        current: relationCount,
        required: criteria.minRelations,
        met: relationCount >= criteria.minRelations,
      },
      {
        label: "플래시카드 복습",
        current: flashcardData.totalReviews,
        required: criteria.minFlashcardReviews,
        met: flashcardData.totalReviews >= criteria.minFlashcardReviews,
      },
      {
        label: "설명 길이",
        current: descriptionLength,
        required: criteria.minDescriptionLength,
        met: descriptionLength >= criteria.minDescriptionLength,
      },
    ];

    const metCount = progress.filter((p) => p.met).length;
    const canPromote = metCount >= 2; // 3개 중 2개 이상 충족
    const score = Math.round((metCount / progress.length) * 100);

    return {
      currentStatus,
      suggestedStatus: canPromote ? "growing" : null,
      canPromote,
      progress,
      score,
    };
  }

  // growing인 경우 evergreen으로의 승격 체크
  if (currentStatus === "growing") {
    const criteria = MATURITY_CRITERIA.toEvergreen;
    const masteryRate =
      flashcardData.totalCount > 0
        ? flashcardData.masteredCount / flashcardData.totalCount
        : 0;

    const progress = [
      {
        label: "연결된 개념",
        current: relationCount,
        required: criteria.minRelations,
        met: relationCount >= criteria.minRelations,
      },
      {
        label: "소크라테스 완료",
        current: socratesComplete ? 1 : 0,
        required: 1,
        met: socratesComplete,
      },
      {
        label: "플래시카드 숙련도",
        current: Math.round(masteryRate * 100),
        required: Math.round(criteria.minFlashcardMastery * 100),
        met: masteryRate >= criteria.minFlashcardMastery,
      },
      {
        label: "설명 길이",
        current: descriptionLength,
        required: criteria.minDescriptionLength,
        met: descriptionLength >= criteria.minDescriptionLength,
      },
    ];

    const metCount = progress.filter((p) => p.met).length;
    const canPromote = metCount >= 3; // 4개 중 3개 이상 충족
    const score = Math.round((metCount / progress.length) * 100);

    return {
      currentStatus,
      suggestedStatus: canPromote ? "evergreen" : null,
      canPromote,
      progress,
      score,
    };
  }

  // evergreen은 이미 최고 레벨
  return {
    currentStatus,
    suggestedStatus: null,
    canPromote: false,
    progress: [],
    score: 100,
  };
}

/**
 * 성숙도 상태에 따른 색상 및 아이콘
 */
export function getMaturityStyle(status: ConceptStatus) {
  switch (status) {
    case "seedling":
      return {
        icon: "🌱",
        color: "green",
        bgColor: "bg-green-100 dark:bg-green-900/30",
        textColor: "text-green-700 dark:text-green-400",
        borderColor: "border-green-300 dark:border-green-700",
      };
    case "growing":
      return {
        icon: "🌿",
        color: "amber",
        bgColor: "bg-amber-100 dark:bg-amber-900/30",
        textColor: "text-amber-700 dark:text-amber-400",
        borderColor: "border-amber-300 dark:border-amber-700",
      };
    case "evergreen":
      return {
        icon: "🌲",
        color: "blue",
        bgColor: "bg-blue-100 dark:bg-blue-900/30",
        textColor: "text-blue-700 dark:text-blue-400",
        borderColor: "border-blue-300 dark:border-blue-700",
      };
    default:
      return {
        icon: "📝",
        color: "gray",
        bgColor: "bg-gray-100 dark:bg-gray-800",
        textColor: "text-gray-700 dark:text-gray-400",
        borderColor: "border-gray-300 dark:border-gray-700",
      };
  }
}

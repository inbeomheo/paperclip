// ============================================================
// 향후 협업 기능을 위한 유틸리티
// 현재는 타입 정의와 플레이스홀더만 포함
// ============================================================

/**
 * 협업 설정 인터페이스
 */
export interface CollaborationConfig {
  /** 협업 기능 활성화 여부 */
  enabled: boolean
  /** 워크스페이스당 최대 멤버 수 */
  maxMembers: number
  /** 공개 공유 허용 여부 */
  allowPublicSharing: boolean
  /** 실시간 동기화 활성화 여부 */
  realTimeSync: boolean
}

/**
 * 기본 협업 설정
 */
export const DEFAULT_COLLABORATION_CONFIG: CollaborationConfig = {
  enabled: false,
  maxMembers: 5,
  allowPublicSharing: false,
  realTimeSync: false,
}

/**
 * 워크스페이스 멤버 역할
 */
export type WorkspaceRole = "owner" | "admin" | "member" | "viewer"

/**
 * 역할별 권한 정의
 */
export const ROLE_PERMISSIONS: Record<WorkspaceRole, {
  canRead: boolean
  canWrite: boolean
  canDelete: boolean
  canInvite: boolean
  canManageRoles: boolean
}> = {
  owner: {
    canRead: true,
    canWrite: true,
    canDelete: true,
    canInvite: true,
    canManageRoles: true,
  },
  admin: {
    canRead: true,
    canWrite: true,
    canDelete: true,
    canInvite: true,
    canManageRoles: false,
  },
  member: {
    canRead: true,
    canWrite: true,
    canDelete: false,
    canInvite: false,
    canManageRoles: false,
  },
  viewer: {
    canRead: true,
    canWrite: false,
    canDelete: false,
    canInvite: false,
    canManageRoles: false,
  },
}

/**
 * 워크스페이스 초대 인터페이스
 */
export interface WorkspaceInvitation {
  id: string
  workspaceId: string
  email: string
  role: WorkspaceRole
  invitedBy: string
  expiresAt: Date
  createdAt: Date
}

// ============================================================
// 향후 구현 예정 함수들
// ============================================================

/**
 * 워크스페이스에 멤버 초대
 * @throws 협업 기능 미구현 에러
 */
export async function inviteMember(
  workspaceId: string,
  email: string,
  role: WorkspaceRole = "member"
): Promise<WorkspaceInvitation> {
  throw new Error("협업 기능은 아직 구현되지 않았습니다.")
}

/**
 * 워크스페이스 멤버 제거
 * @throws 협업 기능 미구현 에러
 */
export async function removeMember(
  workspaceId: string,
  userId: string
): Promise<void> {
  throw new Error("협업 기능은 아직 구현되지 않았습니다.")
}

/**
 * 멤버 역할 변경
 * @throws 협업 기능 미구현 에러
 */
export async function updateMemberRole(
  workspaceId: string,
  userId: string,
  newRole: WorkspaceRole
): Promise<void> {
  throw new Error("협업 기능은 아직 구현되지 않았습니다.")
}

/**
 * 워크스페이스 생성
 * @throws 협업 기능 미구현 에러
 */
export async function createWorkspace(
  name: string,
  description?: string
): Promise<{ id: string; name: string }> {
  throw new Error("협업 기능은 아직 구현되지 않았습니다.")
}

/**
 * 사용자가 특정 권한을 가지고 있는지 확인
 * @returns 현재는 항상 true (단일 사용자 모드)
 */
export function hasPermission(
  role: WorkspaceRole | undefined,
  permission: keyof typeof ROLE_PERMISSIONS.owner
): boolean {
  // 협업 기능 비활성화 시 모든 권한 허용 (단일 사용자 모드)
  if (!DEFAULT_COLLABORATION_CONFIG.enabled) {
    return true
  }

  if (!role) {
    return false
  }

  return ROLE_PERMISSIONS[role][permission]
}

/**
 * 협업 기능 활성화 여부 확인
 */
export function isCollaborationEnabled(): boolean {
  return DEFAULT_COLLABORATION_CONFIG.enabled
}

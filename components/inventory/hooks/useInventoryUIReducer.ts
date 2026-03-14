/**
 * useInventoryUIReducer - InventoryList의 15개+ UI useState를 단일 reducer로 통합
 * 데이터 상태(materials, transactions 등)는 기존 훅에서 관리.
 */

import { useReducer, useEffect, useCallback } from 'react';
import { Material } from '../../../types';
import { DeleteModalState, MenuPosition, ViewMode } from '../types';

// === UI 상태 타입 ===

export interface InventoryUIState {
  // 검색 자동완성 드롭다운
  showNameSuggestions: boolean;
  showSpecSuggestions: boolean;
  // 메뉴/드롭다운 열림 상태
  activeHeaderMenu: string | null;
  activeActionMenuId: string | null;
  menuPosition: MenuPosition | null;
  isSettingsOpen: boolean;
  isColumnSettingsOpen: boolean;
  isMobileFilterOpen: boolean;
  // 뷰 모드
  viewMode: ViewMode;
  // Split View
  isSplitViewEnabled: boolean;
  detailMaterialId: string | null;
  // 모달
  qrMaterial: Material | null;
  isBulkEditModalOpen: boolean;
  isQuantityUpdateOpen: boolean;
  deleteModal: DeleteModalState;
  // 비동기 작업 상태
  isRecalculating: boolean;
}

// === 액션 타입 ===

export type InventoryUIAction =
  // 검색 자동완성
  | { type: 'SET_SHOW_NAME_SUGGESTIONS'; payload: boolean }
  | { type: 'SET_SHOW_SPEC_SUGGESTIONS'; payload: boolean }
  // 메뉴
  | { type: 'SET_ACTIVE_HEADER_MENU'; payload: string | null }
  | { type: 'SET_ACTIVE_ACTION_MENU'; payload: { id: string | null; position?: MenuPosition | null } }
  | { type: 'SET_MENU_POSITION'; payload: MenuPosition | null }
  | { type: 'CLOSE_ALL_MENUS' }
  // 설정/컬럼 드롭다운
  | { type: 'TOGGLE_SETTINGS' }
  | { type: 'SET_SETTINGS_OPEN'; payload: boolean }
  | { type: 'TOGGLE_COLUMN_SETTINGS' }
  | { type: 'SET_COLUMN_SETTINGS_OPEN'; payload: boolean }
  // 모바일 필터
  | { type: 'SET_MOBILE_FILTER_OPEN'; payload: boolean }
  // 뷰 모드
  | { type: 'SET_VIEW_MODE'; payload: ViewMode }
  // Split View
  | { type: 'TOGGLE_SPLIT_VIEW' }
  | { type: 'SET_DETAIL_MATERIAL_ID'; payload: string | null }
  // 모달
  | { type: 'SET_QR_MATERIAL'; payload: Material | null }
  | { type: 'SET_BULK_EDIT_MODAL_OPEN'; payload: boolean }
  | { type: 'SET_QUANTITY_UPDATE_OPEN'; payload: boolean }
  | { type: 'SET_DELETE_MODAL'; payload: DeleteModalState }
  // 비동기
  | { type: 'SET_RECALCULATING'; payload: boolean };

// === 초기값 ===

function loadSplitViewPreference(): boolean {
  try {
    return localStorage.getItem('inventoryListSplitView') === 'true';
  } catch {
    return false;
  }
}

const createInitialState = (): InventoryUIState => ({
  showNameSuggestions: false,
  showSpecSuggestions: false,
  activeHeaderMenu: null,
  activeActionMenuId: null,
  menuPosition: null,
  isSettingsOpen: false,
  isColumnSettingsOpen: false,
  isMobileFilterOpen: false,
  viewMode: 'table',
  isSplitViewEnabled: loadSplitViewPreference(),
  detailMaterialId: null,
  qrMaterial: null,
  isBulkEditModalOpen: false,
  isQuantityUpdateOpen: false,
  deleteModal: { isOpen: false, type: 'single' },
  isRecalculating: false,
});

// === Reducer ===

function inventoryUIReducer(state: InventoryUIState, action: InventoryUIAction): InventoryUIState {
  switch (action.type) {
    case 'SET_SHOW_NAME_SUGGESTIONS':
      return { ...state, showNameSuggestions: action.payload };
    case 'SET_SHOW_SPEC_SUGGESTIONS':
      return { ...state, showSpecSuggestions: action.payload };
    case 'SET_ACTIVE_HEADER_MENU':
      return { ...state, activeHeaderMenu: action.payload };
    case 'SET_ACTIVE_ACTION_MENU':
      return {
        ...state,
        activeActionMenuId: action.payload.id,
        menuPosition: action.payload.position ?? state.menuPosition,
      };
    case 'SET_MENU_POSITION':
      return { ...state, menuPosition: action.payload };
    case 'CLOSE_ALL_MENUS':
      return {
        ...state,
        activeHeaderMenu: null,
        activeActionMenuId: null,
        isSettingsOpen: false,
        isColumnSettingsOpen: false,
        showNameSuggestions: false,
        showSpecSuggestions: false,
      };
    case 'TOGGLE_SETTINGS':
      return { ...state, isSettingsOpen: !state.isSettingsOpen };
    case 'SET_SETTINGS_OPEN':
      return { ...state, isSettingsOpen: action.payload };
    case 'TOGGLE_COLUMN_SETTINGS':
      return { ...state, isColumnSettingsOpen: !state.isColumnSettingsOpen };
    case 'SET_COLUMN_SETTINGS_OPEN':
      return { ...state, isColumnSettingsOpen: action.payload };
    case 'SET_MOBILE_FILTER_OPEN':
      return { ...state, isMobileFilterOpen: action.payload };
    case 'SET_VIEW_MODE':
      return { ...state, viewMode: action.payload };
    case 'TOGGLE_SPLIT_VIEW': {
      const next = !state.isSplitViewEnabled;
      return {
        ...state,
        isSplitViewEnabled: next,
        // Split View 끌 때 상세 패널도 닫기
        detailMaterialId: next ? state.detailMaterialId : null,
      };
    }
    case 'SET_DETAIL_MATERIAL_ID':
      return { ...state, detailMaterialId: action.payload };
    case 'SET_QR_MATERIAL':
      return { ...state, qrMaterial: action.payload };
    case 'SET_BULK_EDIT_MODAL_OPEN':
      return { ...state, isBulkEditModalOpen: action.payload };
    case 'SET_QUANTITY_UPDATE_OPEN':
      return { ...state, isQuantityUpdateOpen: action.payload };
    case 'SET_DELETE_MODAL':
      return { ...state, deleteModal: action.payload };
    case 'SET_RECALCULATING':
      return { ...state, isRecalculating: action.payload };
    default:
      return state;
  }
}

// === 훅 ===

export function useInventoryUIReducer() {
  const [ui, dispatch] = useReducer(inventoryUIReducer, undefined, createInitialState);

  // Split View 설정 localStorage 동기화
  useEffect(() => {
    localStorage.setItem('inventoryListSplitView', String(ui.isSplitViewEnabled));
  }, [ui.isSplitViewEnabled]);

  // 편의 setter (기존 코드와의 호환성 유지)
  const setShowNameSuggestions = useCallback((v: boolean) => dispatch({ type: 'SET_SHOW_NAME_SUGGESTIONS', payload: v }), []);
  const setShowSpecSuggestions = useCallback((v: boolean) => dispatch({ type: 'SET_SHOW_SPEC_SUGGESTIONS', payload: v }), []);
  const setActiveHeaderMenu = useCallback((v: string | null) => dispatch({ type: 'SET_ACTIVE_HEADER_MENU', payload: v }), []);
  const setActiveActionMenuId = useCallback((id: string | null, position?: MenuPosition | null) =>
    dispatch({ type: 'SET_ACTIVE_ACTION_MENU', payload: { id, position } }), []);
  const setMenuPosition = useCallback((v: MenuPosition | null) =>
    dispatch({ type: 'SET_MENU_POSITION', payload: v }), []);
  const setIsSettingsOpen = useCallback((v: boolean) => dispatch({ type: 'SET_SETTINGS_OPEN', payload: v }), []);
  const setIsColumnSettingsOpen = useCallback((v: boolean) => dispatch({ type: 'SET_COLUMN_SETTINGS_OPEN', payload: v }), []);
  const setIsMobileFilterOpen = useCallback((v: boolean) => dispatch({ type: 'SET_MOBILE_FILTER_OPEN', payload: v }), []);
  const setViewMode = useCallback((v: ViewMode) => dispatch({ type: 'SET_VIEW_MODE', payload: v }), []);
  const setIsSplitViewEnabled = useCallback(() => dispatch({ type: 'TOGGLE_SPLIT_VIEW' }), []);
  const setDetailMaterialId = useCallback((v: string | null) => dispatch({ type: 'SET_DETAIL_MATERIAL_ID', payload: v }), []);
  const setQrMaterial = useCallback((v: Material | null) => dispatch({ type: 'SET_QR_MATERIAL', payload: v }), []);
  const setIsBulkEditModalOpen = useCallback((v: boolean) => dispatch({ type: 'SET_BULK_EDIT_MODAL_OPEN', payload: v }), []);
  const setIsQuantityUpdateOpen = useCallback((v: boolean) => dispatch({ type: 'SET_QUANTITY_UPDATE_OPEN', payload: v }), []);
  const setDeleteModal = useCallback((v: DeleteModalState) => dispatch({ type: 'SET_DELETE_MODAL', payload: v }), []);
  const setIsRecalculating = useCallback((v: boolean) => dispatch({ type: 'SET_RECALCULATING', payload: v }), []);

  return {
    ui,
    dispatch,
    // 편의 setter (기존 호환)
    setShowNameSuggestions,
    setShowSpecSuggestions,
    setActiveHeaderMenu,
    setActiveActionMenuId,
    setMenuPosition,
    setIsSettingsOpen,
    setIsColumnSettingsOpen,
    setIsMobileFilterOpen,
    setViewMode,
    toggleSplitView: setIsSplitViewEnabled,
    setDetailMaterialId,
    setQrMaterial,
    setIsBulkEditModalOpen,
    setIsQuantityUpdateOpen,
    setDeleteModal,
    setIsRecalculating,
  };
}

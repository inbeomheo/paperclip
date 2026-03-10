/**
 * 모달 렌더링 안전성 테스트
 * - isOpen: false → true 전환 시 React 훅 순서 위반 크래시 방지
 * - 모든 모달이 if (!isOpen) return null 패턴을 사용하므로,
 *   early return 뒤에 훅이 있으면 렌더 간 훅 개수가 달라져 크래시 발생
 */
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

// 모달 컴포넌트 import
import ExportModal from '@/components/ExportModal';
import ImportModal from '@/components/ImportModal';
import MaterialModal from '@/components/MaterialModal';
import TransactionModal from '@/components/TransactionModal';
import BackupModal from '@/components/BackupModal';
import CloudConnectModal from '@/components/CloudConnectModal';
import GuideModal from '@/components/GuideModal';
import TrashBinModal from '@/components/TrashBinModal';
import BulkEditModal from '@/components/BulkEditModal';
import KeyboardShortcutsModal from '@/components/KeyboardShortcutsModal';

const noop = () => {};
const asyncNoop = async () => {};

describe('모달 렌더링 안전성 (isOpen 전환 시 크래시 방지)', () => {
  it('ExportModal: isOpen false → true 전환 시 크래시 없음', () => {
    const { rerender } = render(
      <ExportModal isOpen={false} onClose={noop} onExport={noop} />
    );
    expect(() => {
      rerender(<ExportModal isOpen={true} onClose={noop} onExport={noop} />);
    }).not.toThrow();
  });

  it('ImportModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = { isOpen: false, onClose: noop, materials: [], suppliers: [], onImport: noop };
    const { rerender } = render(<ImportModal {...props} />);
    expect(() => {
      rerender(<ImportModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('MaterialModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = { isOpen: false, onClose: noop, suppliers: [], onSave: noop };
    const { rerender } = render(<MaterialModal {...props} />);
    expect(() => {
      rerender(<MaterialModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('TransactionModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = { isOpen: false, onClose: noop, materials: [], suppliers: [], onSubmit: noop };
    const { rerender } = render(<TransactionModal {...props} />);
    expect(() => {
      rerender(<TransactionModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('BackupModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = {
      isOpen: false, onClose: noop,
      onExport: () => ({ materials: [], transactions: [], suppliers: [], exportDate: '', version: '1', schemaVersion: 1 }),
      onImport: asyncNoop, localBackups: [], onRestoreLocal: async () => true,
      isCloudConnected: false, uploadCloudBackup: asyncNoop,
      fetchCloudBackups: async () => [], restoreCloudBackup: asyncNoop,
    };
    const { rerender } = render(<BackupModal {...props} />);
    expect(() => {
      rerender(<BackupModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('CloudConnectModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = { isOpen: false, onClose: noop, onConnect: noop, onDisconnect: noop, isConnected: false };
    const { rerender } = render(<CloudConnectModal {...props} />);
    expect(() => {
      rerender(<CloudConnectModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('GuideModal: isOpen false → true 전환 시 크래시 없음', () => {
    const { rerender } = render(<GuideModal isOpen={false} onClose={noop} />);
    expect(() => {
      rerender(<GuideModal isOpen={true} onClose={noop} />);
    }).not.toThrow();
  });

  it('TrashBinModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = {
      isOpen: false, onClose: noop,
      deletedMaterials: [], deletedTransactions: [], deletedSuppliers: [],
      onRestore: noop, onPermanentDelete: noop,
    };
    const { rerender } = render(<TrashBinModal {...props} />);
    expect(() => {
      rerender(<TrashBinModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('BulkEditModal: isOpen false → true 전환 시 크래시 없음', () => {
    const props = { isOpen: false, onClose: noop, selectedCount: 5, suppliers: [], onConfirm: noop };
    const { rerender } = render(<BulkEditModal {...props} />);
    expect(() => {
      rerender(<BulkEditModal {...props} isOpen={true} />);
    }).not.toThrow();
  });

  it('KeyboardShortcutsModal: isOpen false → true 전환 시 크래시 없음', () => {
    const { rerender } = render(
      <KeyboardShortcutsModal isOpen={false} onClose={noop} />
    );
    expect(() => {
      rerender(<KeyboardShortcutsModal isOpen={true} onClose={noop} />);
    }).not.toThrow();
  });
});

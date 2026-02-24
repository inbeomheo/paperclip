import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExportButton } from '../ExportButton';
import type { Concept, Relation } from '@/types';

// Mock download functions
vi.mock('@/lib/export', async () => {
  const actual = await vi.importActual('@/lib/export');
  return {
    ...actual,
    downloadMarkdown: vi.fn(),
    downloadJson: vi.fn(),
  };
});

vi.mock('@/lib/csv', () => ({
  conceptsToCSV: vi.fn(() => 'csv content'),
  downloadCSV: vi.fn(),
}));

vi.mock('@/lib/zip', () => ({
  downloadConceptsAsZip: vi.fn(),
}));

describe('ExportButton', () => {
  const mockConcepts: Concept[] = [
    {
      id: 'concept-1',
      title: 'Test Concept',
      description: 'A test concept',
      definitionL5: 'Test definition',
      type: 'Type',
      status: 'evergreen',
      domain: 'Domain',
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    },
  ];

  const mockRelations: Relation[] = [
    {
      id: 'rel-1',
      fromId: 'concept-1',
      toId: 'concept-2',
      relationType: 'is-a',
      label: null,
      createdAt: new Date('2026-01-01'),
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('버튼을 렌더링한다', () => {
    render(<ExportButton concepts={mockConcepts} relations={mockRelations} />);

    expect(screen.getByText('내보내기')).toBeInTheDocument();
  });

  it('버튼 클릭 시 메뉴가 표시된다', () => {
    render(<ExportButton concepts={mockConcepts} relations={mockRelations} />);

    const button = screen.getByText('내보내기');
    fireEvent.click(button);

    expect(screen.getByText('ZIP 아카이브')).toBeInTheDocument();
    expect(screen.getByText('마크다운')).toBeInTheDocument();
    expect(screen.getByText('CSV')).toBeInTheDocument();
    expect(screen.getByText('JSON 백업')).toBeInTheDocument();
  });

  it('메뉴에 개념 개수를 표시한다', () => {
    render(<ExportButton concepts={mockConcepts} relations={mockRelations} />);

    const button = screen.getByText('내보내기');
    fireEvent.click(button);

    // 개념이 1개일 때 "1개" 텍스트가 포함된 요소가 있음 (텍스트가 분리되어 있음)
    const countElements = screen.getAllByText(/개$/);
    expect(countElements.length).toBeGreaterThan(0);
  });

  it('마크다운 익스포트 버튼이 동작한다', async () => {
    const { downloadMarkdown } = await import('@/lib/export');

    render(<ExportButton concepts={mockConcepts} relations={mockRelations} />);

    const button = screen.getByText('내보내기');
    fireEvent.click(button);

    const markdownOption = screen.getByText('마크다운');
    fireEvent.click(markdownOption);

    expect(downloadMarkdown).toHaveBeenCalled();
  });

  it('JSON 백업 버튼이 동작한다', async () => {
    const { downloadJson } = await import('@/lib/export');

    render(<ExportButton concepts={mockConcepts} relations={mockRelations} />);

    const button = screen.getByText('내보내기');
    fireEvent.click(button);

    const jsonOption = screen.getByText('JSON 백업');
    fireEvent.click(jsonOption);

    expect(downloadJson).toHaveBeenCalled();
  });

  it('CSV 익스포트 버튼이 동작한다', async () => {
    const { downloadCSV } = await import('@/lib/csv');

    render(<ExportButton concepts={mockConcepts} relations={mockRelations} />);

    const button = screen.getByText('내보내기');
    fireEvent.click(button);

    const csvOption = screen.getByText('CSV');
    fireEvent.click(csvOption);

    expect(downloadCSV).toHaveBeenCalled();
  });

  it('빈 데이터로도 렌더링된다', () => {
    render(<ExportButton concepts={[]} relations={[]} />);

    expect(screen.getByText('내보내기')).toBeInTheDocument();
  });
});

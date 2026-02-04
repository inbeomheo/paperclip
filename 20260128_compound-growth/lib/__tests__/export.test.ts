import { describe, it, expect } from 'vitest';
import {
  conceptToMarkdown,
  conceptsToMarkdownFiles,
  exportToJson,
} from '../export';
import type { Concept, Relation } from '@/types';

describe('export utilities', () => {
  const mockConcept: Concept = {
    id: 'concept-1',
    title: 'Test Driven Development',
    description: 'A software development approach where tests are written before code.',
    definitionL5: 'TDD는 테스트를 먼저 작성하고 코드를 나중에 작성하는 개발 방법론이다.',
    type: 'Methodology',
    status: 'evergreen',
    domain: 'Software Engineering',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-15'),
  };

  const mockRelatedConcept1: Concept = {
    id: 'concept-2',
    title: 'Unit Testing',
    description: 'Testing individual units of code.',
    definitionL5: null,
    type: 'Practice',
    status: 'growing',
    domain: 'Software Engineering',
    createdAt: new Date('2026-01-02'),
    updatedAt: new Date('2026-01-10'),
  };

  const mockRelatedConcept2: Concept = {
    id: 'concept-3',
    title: 'Refactoring',
    description: 'Improving code structure without changing behavior.',
    definitionL5: null,
    type: 'Practice',
    status: 'seedling',
    domain: 'Software Engineering',
    createdAt: new Date('2026-01-03'),
    updatedAt: new Date('2026-01-12'),
  };

  const mockRelations: Relation[] = [
    {
      id: 'rel-1',
      fromId: 'concept-1',
      toId: 'concept-2',
      relationType: 'has-part',
      label: 'includes',
      createdAt: new Date('2026-01-05'),
    },
    {
      id: 'rel-2',
      fromId: 'concept-1',
      toId: 'concept-3',
      relationType: 'causes',
      label: 'encourages',
      createdAt: new Date('2026-01-06'),
    },
  ];

  const allConcepts = [mockConcept, mockRelatedConcept1, mockRelatedConcept2];

  describe('conceptToMarkdown', () => {
    it('단일 개념을 마크다운으로 변환한다', () => {
      const markdown = conceptToMarkdown(mockConcept, mockRelations, allConcepts);

      expect(markdown).toContain('# Test Driven Development');
      expect(markdown).toContain('**Type**: Methodology');
      expect(markdown).toContain('**Status**: evergreen');
      expect(markdown).toContain('**Domain**: Software Engineering');
    });

    it('한 문장 정의(L5)를 포함한다', () => {
      const markdown = conceptToMarkdown(mockConcept, mockRelations, allConcepts);

      expect(markdown).toContain('## 한 문장 정의 (L5)');
      expect(markdown).toContain('TDD는 테스트를 먼저 작성하고 코드를 나중에 작성하는 개발 방법론이다.');
    });

    it('설명을 포함한다', () => {
      const markdown = conceptToMarkdown(mockConcept, mockRelations, allConcepts);

      expect(markdown).toContain('## 설명');
      expect(markdown).toContain('A software development approach where tests are written before code.');
    });

    it('연결된 개념을 [[wikilink]] 형식으로 포함한다', () => {
      const markdown = conceptToMarkdown(mockConcept, mockRelations, allConcepts);

      expect(markdown).toContain('## 연결된 개념');
      expect(markdown).toContain('**has-part**: [[Unit Testing]]');
      expect(markdown).toContain('**causes**: [[Refactoring]]');
    });

    it('생성/수정 타임스탬프를 포함한다', () => {
      const markdown = conceptToMarkdown(mockConcept, mockRelations, allConcepts);

      expect(markdown).toContain('Created:');
      expect(markdown).toContain('Updated:');
    });

    it('관계가 없는 개념도 올바르게 변환한다', () => {
      const markdown = conceptToMarkdown(mockConcept, [], allConcepts);

      expect(markdown).toContain('# Test Driven Development');
      expect(markdown).not.toContain('[[Unit Testing]]');
    });

    it('정의가 없는 개념도 처리한다', () => {
      const conceptWithoutDef: Concept = {
        ...mockConcept,
        definitionL5: null,
      };

      const markdown = conceptToMarkdown(conceptWithoutDef, [], allConcepts);

      expect(markdown).toContain('# Test Driven Development');
      expect(markdown).not.toContain('## 한 문장 정의 (L5)');
    });
  });

  describe('conceptsToMarkdownFiles', () => {
    it('여러 개념을 파일 배열로 변환한다', () => {
      const files = conceptsToMarkdownFiles(allConcepts, mockRelations);

      expect(files).toHaveLength(3);
      expect(files[0].filename).toBe('Test Driven Development.md');
      expect(files[1].filename).toBe('Unit Testing.md');
      expect(files[2].filename).toBe('Refactoring.md');
    });

    it('각 파일에 올바른 내용이 포함된다', () => {
      const files = conceptsToMarkdownFiles(allConcepts, mockRelations);

      expect(files[0].content).toContain('# Test Driven Development');
      expect(files[0].content).toContain('[[Unit Testing]]');
      expect(files[0].content).toContain('[[Refactoring]]');

      expect(files[1].content).toContain('# Unit Testing');
      expect(files[2].content).toContain('# Refactoring');
    });

    it('빈 배열을 처리한다', () => {
      const files = conceptsToMarkdownFiles([], []);

      expect(files).toHaveLength(0);
    });
  });

  describe('exportToJson', () => {
    it('개념과 관계를 JSON 문자열로 변환한다', () => {
      const jsonString = exportToJson(allConcepts, mockRelations);
      const parsed = JSON.parse(jsonString);

      expect(parsed).toHaveProperty('concepts');
      expect(parsed).toHaveProperty('relations');
      expect(parsed).toHaveProperty('exportedAt');
      expect(parsed).toHaveProperty('version');
    });

    it('올바른 개수의 개념과 관계를 포함한다', () => {
      const jsonString = exportToJson(allConcepts, mockRelations);
      const parsed = JSON.parse(jsonString);

      expect(parsed.concepts).toHaveLength(3);
      expect(parsed.relations).toHaveLength(2);
    });

    it('버전 정보를 포함한다', () => {
      const jsonString = exportToJson(allConcepts, mockRelations);
      const parsed = JSON.parse(jsonString);

      expect(parsed.version).toBe('1.0.0');
    });

    it('내보내기 타임스탬프를 포함한다', () => {
      const jsonString = exportToJson(allConcepts, mockRelations);
      const parsed = JSON.parse(jsonString);

      expect(parsed.exportedAt).toBeTruthy();
      expect(new Date(parsed.exportedAt).getTime()).toBeGreaterThan(0);
    });

    it('빈 데이터도 처리한다', () => {
      const jsonString = exportToJson([], []);
      const parsed = JSON.parse(jsonString);

      expect(parsed.concepts).toHaveLength(0);
      expect(parsed.relations).toHaveLength(0);
    });
  });
});

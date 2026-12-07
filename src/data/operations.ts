import type { OperationDefinition, OperationId } from '../types';

/**
 * The three transformative operations ARCANA will offer.
 * Day 1 renders the full selection experience; execution arrives later.
 */
export const OPERATIONS: readonly OperationDefinition[] = [
  {
    id: 'illuminate',
    name: 'Illuminate',
    title: 'Add Comments & Docstrings',
    description: 'Make code easier to understand through meaningful documentation.',
  },
  {
    id: 'prove',
    name: 'Prove',
    title: 'Generate Test Cases',
    description: 'Generate comprehensive tests, including edge cases.',
  },
  {
    id: 'transmute',
    name: 'Transmute',
    title: 'Port Code',
    description: 'Transform source code into another programming language.',
  },
];

export function getOperation(id: OperationId): OperationDefinition {
  const operation = OPERATIONS.find((option) => option.id === id);
  if (!operation) {
    throw new Error(`Unknown operation id: ${id}`);
  }
  return operation;
}

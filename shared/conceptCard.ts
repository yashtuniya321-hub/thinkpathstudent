import { PRACTICE_ARRAY, PRACTICE_TARGET } from './types.js';

export const OFFICIAL_CONCEPT_CARD = {
  title: 'Binary Search',
  objective:
    'Trace Binary Search on a sorted array by maintaining low and high bounds, computing the midpoint, comparing values, and halving the search space until the target is found or the range is empty.',
  precondition: 'The array must be sorted in ascending order.',
  midpointFormula: 'mid = Math.floor((low + high) / 2)',
  midpointFormulaDisplay: 'mid = ⌊(low + high) / 2⌋',
  rules: [
    'Start with low = 0 and high = array.length - 1 (zero-based indices).',
    'While low <= high, compute mid = floor((low + high) / 2).',
    'If array[mid] === target, the target is found at index mid.',
    'If array[mid] < target, discard the left half including mid by setting low = mid + 1.',
    'If array[mid] > target, discard the right half including mid by setting high = mid - 1.',
    'If low > high, the target is not in the array (terminate).',
  ],
  practiceProblem: {
    array: [...PRACTICE_ARRAY],
    target: PRACTICE_TARGET,
    prompt:
      'Trace Binary Search to find target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. Include initial low/high, every midpoint index and value, boundary updates, the final index, and the number of inspections.',
  },
} as const;

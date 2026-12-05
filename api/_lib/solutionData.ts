import { SolutionStep } from '../../shared/types.js';

export const SERVER_SOLUTION_STEPS: SolutionStep[] = [
  {
    step: 1,
    low: 0,
    high: 8,
    mid: 4,
    value: 23,
    boundaryUpdate: 'Set low to 5',
    comparisonExplanation:
      'Step 1: low 0, high 8, mid 4, value 23. Since 23 < 31, discard indices 0–4 and set low to 5.',
    eliminatedIndices: [0, 1, 2, 3, 4],
    found: false,
  },
  {
    step: 2,
    low: 5,
    high: 8,
    mid: 6,
    value: 38,
    boundaryUpdate: 'Set high to 5',
    comparisonExplanation:
      'Step 2: low 5, high 8, mid 6, value 38. Since 38 > 31, discard indices 6–8 and set high to 5.',
    eliminatedIndices: [0, 1, 2, 3, 4, 6, 7, 8],
    found: false,
  },
  {
    step: 3,
    low: 5,
    high: 5,
    mid: 5,
    value: 31,
    boundaryUpdate: 'Found at index 5',
    comparisonExplanation:
      'Step 3: low 5, high 5, mid 5, value 31. Value matches target 31. Found at index 5 (three middle elements inspected).',
    eliminatedIndices: [0, 1, 2, 3, 4, 6, 7, 8],
    found: true,
  },
];

export const SERVER_WORKED_SOLUTION_SUMMARY = `Worked Solution:
• Step 1: low 0, high 8, mid 4, value 23. Set low to 5.
• Step 2: low 5, high 8, mid 6, value 38. Set high to 5.
• Step 3: low 5, high 5, mid 5, value 31. Found at index 5.
• Result: three middle elements inspected.`;

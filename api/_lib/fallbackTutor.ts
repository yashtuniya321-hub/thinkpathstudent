import {
  AIModelOutput,
  MisconceptionType,
  ReasoningFingerprint,
  SessionState,
} from '../../shared/types.js';

export function evaluateWithFallback(
  input: string,
  state: SessionState
): AIModelOutput {
  const text = input.toLowerCase();
  const trimmed = input.trim();
  const evidenceQuote =
    trimmed.length > 0
      ? trimmed.length > 110
        ? `${trimmed.slice(0, 107)}...`
        : trimmed
      : undefined;

  // Detect specific reasoning components in learner's explanation
  const mentionsSorted =
    /\b(sorted|ascending|in order|ordered)\b/.test(text);
  const mentionsMid4or23 =
    /\b(mid\s*(=|is|:)?\s*4|index\s*4|arr\[4\]|23)\b/.test(text);
  const mentionsMid6or38 =
    /\b(mid\s*(=|is|:)?\s*6|index\s*6|arr\[6\]|38)\b/.test(text);
  const mentionsMid5orIndex5 =
    /\b(mid\s*(=|is|:)?\s*5|index\s*5|arr\[5\]|at\s*5|position\s*5)\b/.test(text);
  const mentionsLow5 =
    /\b(low\s*(=|becomes|to|is)?\s*5|mid\s*\+\s*1)\b/.test(text);
  const mentionsHigh5 =
    /\b(high\s*(=|becomes|to|is)?\s*5|mid\s*-\s*1)\b/.test(text);
  const mentionsRightHalf =
    /\b(right\s+half|upper\s+half|greater\s+than\s+23|23\s*<\s*31|31\s*>\s*23|discard\s+(the\s+)?left)\b/.test(
      text
    );
  const mentionsLeftHalf =
    /\b(left\s+half|lower\s+half|less\s+than\s+38|38\s*>\s*31|31\s*<\s*38|discard\s+(the\s+)?right)\b/.test(
      text
    );
  const mentionsTermination =
    /\b(found|match|equals?\s*31|31\s*==\s*31|target\s+found|stops?|terminat)\b/.test(
      text
    );

  // Detect misconceptions
  const misconceptions: MisconceptionType[] = [];
  const specificMisconceptions: string[] = [];

  if (
    /\b(1-based|one-based|index\s*6\s*is\s*31|6th\s*element\s*is\s*31|index\s*1\s*to\s*9|high\s*=\s*9)\b/.test(
      text
    )
  ) {
    misconceptions.push('incorrect_indexing');
    specificMisconceptions.push(
      'Used 1-based indexing instead of zero-based indexing (indices 0 through 8).'
    );
  }

  if (
    /\b(linear\s+search|check\s+(each|every)\s+element|one\s+by\s+one|scan\s+from\s+left)\b/.test(
      text
    )
  ) {
    misconceptions.push('linear_vs_binary_confusion');
    specificMisconceptions.push(
      'Described a linear scan rather than halving the sorted search space via Binary Search.'
    );
  }

  if (
    /\b(low\s*=\s*mid\b(?!\s*\+)|high\s*=\s*mid\b(?!\s*-))\b/.test(text)
  ) {
    misconceptions.push('boundary_updates');
    specificMisconceptions.push(
      'Updated low or high to mid instead of excluding mid (low = mid + 1 or high = mid - 1).'
    );
  }

  if (/\b(mid\s*=\s*3|mid\s*=\s*7)\b/.test(text)) {
    misconceptions.push('midpoint_calculation');
    specificMisconceptions.push(
      'Misapplied the midpoint formula mid = floor((low + high) / 2).'
    );
  }

  if (/\b(23\s*>\s*31|go\s+left\s+from\s+23|38\s*<\s*31|go\s+right\s+from\s+38)\b/.test(text)) {
    misconceptions.push('search_direction');
    specificMisconceptions.push(
      'Reversed the comparison direction when deciding which half of the array to keep.'
    );
  }

  if (misconceptions.length === 0) {
    misconceptions.push('none');
  }

  const fingerprint: ReasoningFingerprint = {
    sortedArrayUnderstanding: mentionsSorted ? 'Demonstrated' : 'Not Observed',
    midpointCalculation:
      misconceptions.includes('midpoint_calculation')
        ? 'Needs Practice'
        : mentionsMid4or23 && (mentionsMid6or38 || mentionsMid5orIndex5)
          ? 'Demonstrated'
          : mentionsMid4or23
            ? 'Needs Practice'
            : 'Not Observed',
    searchDirection:
      misconceptions.includes('search_direction')
        ? 'Needs Practice'
        : mentionsRightHalf && mentionsLeftHalf
          ? 'Demonstrated'
          : mentionsRightHalf || mentionsLeftHalf
            ? 'Needs Practice'
            : 'Not Observed',
    boundaryUpdates:
      misconceptions.includes('boundary_updates')
        ? 'Needs Practice'
        : mentionsLow5 && mentionsHigh5
          ? 'Demonstrated'
          : mentionsLow5 || mentionsHigh5
            ? 'Needs Practice'
            : 'Not Observed',
    terminationReasoning:
      mentionsTermination && mentionsMid5orIndex5
        ? 'Demonstrated'
        : mentionsTermination
          ? 'Needs Practice'
          : 'Not Observed',
  };

  const strengths: string[] = [];
  if (mentionsSorted) strengths.push('Recognized that the array is sorted.');
  if (mentionsMid4or23) strengths.push('Identified the initial midpoint (index 4, value 23).');
  if (mentionsRightHalf || mentionsLow5)
    strengths.push('Correctly narrowed the search to the upper half after comparing 23 < 31.');
  if (mentionsMid6or38)
    strengths.push('Computed the second midpoint (index 6, value 38).');
  if (mentionsLeftHalf || mentionsHigh5)
    strengths.push('Correctly narrowed the search to the lower half after comparing 38 > 31.');
  if (mentionsMid5orIndex5 && mentionsTermination)
    strengths.push('Located target 31 at zero-based index 5 and terminated.');

  // Evaluate completeness for a full correct answer
  const hasCoreSteps =
    mentionsMid4or23 &&
    (mentionsLow5 || mentionsRightHalf) &&
    mentionsMid6or38 &&
    (mentionsHigh5 || mentionsLeftHalf) &&
    mentionsMid5orIndex5 &&
    specificMisconceptions.length === 0;

  if (hasCoreSteps) {
    return {
      classification: 'correct',
      isCorrect: true,
      misconceptions: ['none'],
      missingSteps: [],
      observedStrengths:
        strengths.length > 0
          ? strengths
          : ['Accurately traced all three Binary Search iterations to index 5.'],
      specificMisconceptions: [],
      evidenceQuote,
      reasoningFingerprint: {
        sortedArrayUnderstanding: mentionsSorted ? 'Demonstrated' : 'Demonstrated',
        midpointCalculation: 'Demonstrated',
        searchDirection: 'Demonstrated',
        boundaryUpdates: 'Demonstrated',
        terminationReasoning: 'Demonstrated',
      },
      tutorMessage:
        'Well reasoned. You traced all three Binary Search iterations accurately—from mid = 4 (23), updating low = 5, to mid = 6 (38), updating high = 5, and finding target 31 at index 5.',
      evidenceExplanation:
        'You demonstrated how Binary Search halves the search space at each step using zero-based midpoint calculation and inclusive boundary updates.',
      nextStepRecommendation:
        'Try tracing Binary Search when the target is absent from the array to practice the termination condition (low > high).',
    };
  }

  // Turn 1 neutral clarification if essential information is missing (e.g., just says "index 5" or "31" without steps)
  // Note: explicit help requests ("I need help", "hint", "stuck") get Hint 1 directly rather than clarification.
  const isHelpRequest = /\b(help|stuck|hint|don'?t\s+know|not\s+sure)\b/.test(text);
  const wordCount = trimmed.split(/\s+/).length;
  const isBareAnswer =
    !isHelpRequest &&
    wordCount <= 8 &&
    !mentionsMid4or23 &&
    !mentionsMid6or38 &&
    specificMisconceptions.length === 0;

  if (state.turnsUsed === 0 && !state.clarificationUsed && isBareAnswer) {
    return {
      classification: 'missing_info',
      isCorrect: false,
      misconceptions: ['none'],
      missingSteps: [
        'Initial bounds (low, high) and first midpoint calculation',
        'Comparison and boundary updates across iterations',
      ],
      observedStrengths: strengths,
      specificMisconceptions: [],
      evidenceQuote,
      reasoningFingerprint: fingerprint,
      tutorMessage:
        'Could you walk through the steps you used to reach that conclusion? Specifically, which indices do low, high, and mid take in the first step?',
      socraticQuestion:
        'Starting with low = 0 and high = 8, what is mid = floor((low + high) / 2), and how does its value compare to 31?',
      evidenceExplanation:
        'The response stated a brief conclusion without showing the midpoint calculations or boundary updates.',
      nextStepRecommendation:
        'Write out each iteration showing low, high, mid, and how the search range shrinks.',
    };
  }

  // Progressive hint generation without revealing the final answer
  const missingSteps: string[] = [];
  if (!mentionsMid4or23) missingSteps.push('First midpoint at index 4 (value 23)');
  if (!mentionsLow5 && !mentionsRightHalf) missingSteps.push('Updating low = mid + 1 = 5');
  if (!mentionsMid6or38) missingSteps.push('Second midpoint at index 6 (value 38)');
  if (!mentionsHigh5 && !mentionsLeftHalf) missingSteps.push('Updating high = mid - 1 = 5');
  if (!mentionsMid5orIndex5) missingSteps.push('Final midpoint check and termination');

  let tutorMessage = '';
  let socraticQuestion = '';

  if (specificMisconceptions.length > 0) {
    tutorMessage = `Let's examine one key detail from the Concept Card: ${specificMisconceptions[0]}`;
    socraticQuestion = !mentionsMid4or23
      ? 'With zero-based indices 0 through 8, what is floor((0 + 8) / 2), and what value sits at that index?'
      : 'When array[mid] is not equal to 31, why do we set low = mid + 1 or high = mid - 1 instead of keeping mid in the range?';
  } else if (!mentionsMid4or23 || (!mentionsLow5 && !mentionsRightHalf)) {
    tutorMessage =
      'Start with the full sorted array from low = 0 to high = 8. Use mid = floor((low + high) / 2) to inspect the middle element first.';
    socraticQuestion =
      'At index 4 the value is 23. Since 23 < 31, what should the new value of low be?';
  } else if (!mentionsMid6or38 || (!mentionsHigh5 && !mentionsLeftHalf)) {
    tutorMessage =
      'Good start on the first half! Now that low = 5 and high = 8, apply the same midpoint formula to the remaining subarray.';
    socraticQuestion =
      'What is floor((5 + 8) / 2), and after comparing that value to 31, how does high update?';
  } else {
    tutorMessage =
      'You are very close—you have narrowed the search range down to a single remaining element.';
    socraticQuestion =
      'With your updated low and high bounds, what is the final midpoint index, what value is there, and why does the search terminate?';
  }

  return {
    classification: strengths.length > 0 ? 'partial' : 'incorrect',
    isCorrect: false,
    misconceptions,
    missingSteps,
    observedStrengths: strengths,
    specificMisconceptions,
    evidenceQuote,
    reasoningFingerprint: fingerprint,
    tutorMessage,
    socraticQuestion,
    evidenceExplanation:
      strengths.length > 0
        ? `You showed partial progress (${strengths.join(' ')}), while some iteration steps or boundary updates remained incomplete.`
        : 'Your response did not yet demonstrate the step-by-step Binary Search midpoint and boundary updates.',
    nextStepRecommendation:
      'Practice tracing low, high, and mid in a small table for each iteration of Binary Search.',
  };
}

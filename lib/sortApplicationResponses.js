// Officer and admin application pop-ups render stored responses in save order.
// Applicants see committee questions sorted by `order`, and answers are appended
// as each question is filled in, so save order often does not match the form.
export default function sortApplicationResponses(responses, customQuestions) {
  if (!Array.isArray(responses) || responses.length === 0) return [];

  const questions = Array.isArray(customQuestions) ? [...customQuestions] : [];
  questions.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const indexByKey = new Map(questions.map((question, index) => [question.questionKey, index]));

  return [...responses].sort((left, right) => {
    const leftIndex = indexByKey.has(left.questionKey)
      ? indexByKey.get(left.questionKey)
      : Number.POSITIVE_INFINITY;
    const rightIndex = indexByKey.has(right.questionKey)
      ? indexByKey.get(right.questionKey)
      : Number.POSITIVE_INFINITY;
    return leftIndex - rightIndex;
  });
}

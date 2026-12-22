import sortApplicationResponses from "@/lib/sortApplicationResponses";

const QUESTIONS = [
  { questionKey: "why_hack", questionText: "Why do you want to join Hack?", order: 0 },
  { questionKey: "experience", questionText: "Describe a project you built.", order: 1 },
  { questionKey: "availability", questionText: "How many hours can you commit?", order: 2 },
];

describe("sortApplicationResponses", () => {
  test("orders stored answers to match the committee question order", () => {
    const storedOutOfOrder = [
      { questionKey: "availability", question: "How many hours can you commit?", answer: "8 hours" },
      { questionKey: "why_hack", question: "Why do you want to join Hack?", answer: "I like building tools." },
      { questionKey: "experience", question: "Describe a project you built.", answer: "A class scheduler." },
    ];

    expect(sortApplicationResponses(storedOutOfOrder, QUESTIONS).map((response) => response.questionKey)).toEqual([
      "why_hack",
      "experience",
      "availability",
    ]);
  });

  test("uses the question order field rather than array position", () => {
    const questionsOutOfArrayOrder = [
      { questionKey: "availability", questionText: "How many hours can you commit?", order: 2 },
      { questionKey: "why_hack", questionText: "Why do you want to join Hack?", order: 0 },
      { questionKey: "experience", questionText: "Describe a project you built.", order: 1 },
    ];
    const stored = [
      { questionKey: "experience", question: "Describe a project you built.", answer: "A class scheduler." },
      { questionKey: "availability", question: "How many hours can you commit?", answer: "8 hours" },
      { questionKey: "why_hack", question: "Why do you want to join Hack?", answer: "I like building tools." },
    ];

    expect(sortApplicationResponses(stored, questionsOutOfArrayOrder).map((response) => response.questionKey)).toEqual([
      "why_hack",
      "experience",
      "availability",
    ]);
  });

  test("keeps unknown question keys after known committee questions", () => {
    const stored = [
      { questionKey: "legacy", question: "Old question", answer: "kept" },
      { questionKey: "why_hack", question: "Why do you want to join Hack?", answer: "I like building tools." },
    ];

    expect(sortApplicationResponses(stored, QUESTIONS).map((response) => response.questionKey)).toEqual([
      "why_hack",
      "legacy",
    ]);
  });

  test("returns an empty list when there are no responses", () => {
    expect(sortApplicationResponses([], QUESTIONS)).toEqual([]);
    expect(sortApplicationResponses(null, QUESTIONS)).toEqual([]);
  });

  test("matches by questionKey and keeps each answer with its question", () => {
    const stored = [
      { questionKey: "availability", question: "Hours?", answer: "8 hours" },
      { questionKey: "why_hack", question: "Why Hack?", answer: "I like building tools." },
      { questionKey: "experience", question: "Project?", answer: "A class scheduler." },
    ];

    expect(sortApplicationResponses(stored, QUESTIONS)).toEqual([
      { questionKey: "why_hack", question: "Why Hack?", answer: "I like building tools." },
      { questionKey: "experience", question: "Project?", answer: "A class scheduler." },
      { questionKey: "availability", question: "Hours?", answer: "8 hours" },
    ]);
  });

  test("keeps stored order when committee questions are missing", () => {
    const stored = [
      { questionKey: "availability", question: "How many hours can you commit?", answer: "8 hours" },
      { questionKey: "why_hack", question: "Why do you want to join Hack?", answer: "I like building tools." },
    ];

    expect(sortApplicationResponses(stored, undefined).map((response) => response.questionKey)).toEqual([
      "availability",
      "why_hack",
    ]);
    expect(sortApplicationResponses(stored, []).map((response) => response.questionKey)).toEqual([
      "availability",
      "why_hack",
    ]);
  });

  test("keeps historical questions after current ones and preserves their stored order", () => {
    const stored = [
      { questionKey: "legacy_b", question: "Old question B", answer: "second leftover" },
      { questionKey: "availability", question: "How many hours can you commit?", answer: "8 hours" },
      { questionKey: "legacy_a", question: "Old question A", answer: "first leftover" },
      { questionKey: "why_hack", question: "Why do you want to join Hack?", answer: "I like building tools." },
    ];

    expect(sortApplicationResponses(stored, QUESTIONS).map((response) => response.questionKey)).toEqual([
      "why_hack",
      "availability",
      "legacy_b",
      "legacy_a",
    ]);
  });
});

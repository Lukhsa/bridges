import { generate, hash } from "./engine";
self.onmessage = (e: MessageEvent<{ seed: string; difficulty: string }>) => {
  const { seed, difficulty } = e.data;
  try {
    const size = difficulty === "easy" ? 4 : difficulty === "hard" ? 7 : 5,
      count =
        difficulty === "easy"
          ? 8
          : difficulty === "hard"
            ? 23
            : difficulty === "sky"
              ? 15
              : 13;
    const puzzle = generate(
      hash(seed + ":" + difficulty),
      size,
      count,
      difficulty === "sky",
    );
    puzzle.id = "voyage-" + hash(seed + ":" + difficulty);
    self.postMessage({ puzzle });
  } catch {
    self.postMessage({
      error: "This chart was too tangled. Try a different seed.",
    });
  }
};

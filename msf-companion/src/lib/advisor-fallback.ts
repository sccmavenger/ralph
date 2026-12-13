export function getDefaultFallback() {
  return {
    topTeams: [
      { name: "Finish one raid squad", reason: "Concentrate gear instead of spreading resources across unfinished teams.", priority: 1 },
      { name: "Protect your Arena core", reason: "Avoid replacing invested characters until you can compare the full replacement team.", priority: 2 },
      { name: "Build Crucible depth", reason: "Keep enough complete teams for offense before adding luxury defenses.", priority: 3 },
    ],
    farmingPriorities: [
      { character: "Your next unlock requirement", location: "Use the in-game Find button", reason: "Verify the current source before spending campaign energy or currency." },
      { character: "Your next Dark Dimension team", location: "Check your Planner", reason: "Farm the largest roster gaps first and avoid speculative upgrades." },
    ],
    eventRecommendations: [
      { event: "Blitz", recommendation: "Rotate your top 8 teams for maximum milestone rewards" },
      { event: "Cosmic Crucible", recommendation: "Focus defense setup before attacking" },
    ],
    generatedAt: new Date().toISOString(),
    isDefault: true,
    notice: "Live and cached meta data are unavailable, so these are general planning guardrails—not current team or farming claims.",
  };
}

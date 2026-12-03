export const initialProjectFilter = { selected: 0, displayed: 0, phase: "idle", cardIndex: 0 };

export function projectFilterTransition(state, action) {
  if (action.type === "reset") {
    return { ...initialProjectFilter, selected: action.index, displayed: action.index };
  }

  if (action.type === "select") {
    if (action.index === state.selected) return state;
    if (state.phase === "idle" || state.phase === "spread") {
      return { ...state, selected: action.index, phase: "gather", cardIndex: action.cardIndex };
    }
    // While the stack is turning, keep only the latest destination.
    return { ...state, selected: action.index };
  }

  if (action.type !== "finished" || action.phase !== state.phase) return state;
  switch (state.phase) {
    case "gather":
    case "flip-in":
      return { ...state, phase: state.selected === state.displayed && state.cardIndex === 0 ? "spread" : "flip-out" };
    case "flip-out":
      // The old face is edge-on here. The new face starts at the opposite edge.
      return { ...state, displayed: state.selected, phase: "flip-in", cardIndex: 0 };
    case "spread":
      return { ...state, phase: "idle" };
    default:
      return state;
  }
}

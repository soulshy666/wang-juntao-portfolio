export const initialProjectFilter = { selected: 0, displayed: 0, phase: "idle", cardIndex: 0 };

export function projectFilterTransition(state, action) {
  if (action.type === "reset") {
    return { ...initialProjectFilter, selected: action.index, displayed: action.index };
  }

  if (action.type === "select") {
    if (state.phase !== "idle") return state;
    return { ...state, selected: action.index, phase: "gather", cardIndex: action.cardIndex };
  }

  if (action.type !== "finished" || action.phase !== state.phase) return state;
  switch (state.phase) {
    case "gather":
      return { ...state, phase: "flip-out" };
    case "flip-out":
      return { ...state, phase: "open-pack" };
    case "open-pack":
      return { ...state, displayed: state.selected, phase: "flip-in", cardIndex: 0 };
    case "flip-in":
      return { ...state, phase: "spread" };
    case "spread":
      return { ...state, phase: "idle" };
    default:
      return state;
  }
}

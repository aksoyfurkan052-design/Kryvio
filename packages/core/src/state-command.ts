export function applyStateCommand<State, Action>(
  previous: State,
  action: Action,
  reducer: (state: State, action: Action) => State,
  commit: (next: State) => void,
) {
  const next = reducer(previous, action)
  commit(next)
  return { previous, next, action }
}

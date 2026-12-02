// The core of the stageshow kit (stage, act, cursor, window), vendored for the
// landing page's product shots. Upstream: the stageshow skill's kit/ folder.
// Local edits: strict-mode fixes for this repo's tsconfig only.
export { Stage } from './stage'
export type { StageProps, Play } from './stage'
export type { Act, Script } from './act'
export type { Point, Rect, Target } from './measure'
export { Window } from './window'
export type { WindowProps } from './window'
export { useReducedMotion } from './reduced-motion'

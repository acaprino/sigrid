// The `./body-progress` entry of the package: `BodyProgress`, a figure of a person in 3D cut into a hundred slices and lit
// from the feet up by how much of a way is done. Kept separate because it draws with WebGL 2 and carries its figures:
// the one an app shows (about 65 kB) is loaded when the part comes near the view, and none of it reaches the other entries.
export { BodyProgress, type BodyFigure, type BodyProgressProps, type BodyStance } from './components/body-progress'

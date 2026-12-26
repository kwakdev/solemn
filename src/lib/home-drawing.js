// The home page drawing is an animated image, not a video, so browsers never
// block it from playing or put a play button on it (iPhone Low Power Mode does
// that to videos). It holds one loop of the drawing. The still is its first
// frame, for visitors who ask their device for reduced motion.
export const HOME_DRAWING = "/home/drawing.webp";
export const HOME_DRAWING_STILL = "/home/drawing-still.webp";
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export const PROJECT_STOPS = [0.44, 0.70, 0.96] as const;

export function smoothRange(value: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function sampleStory(progress: number) {
  const position = smoothRange(progress, 0.52, 0.66) + smoothRange(progress, 0.78, 0.92);
  return {
    progress,
    entrance: smoothRange(progress, 0.13, 0.40),
    position,
    active: Math.round(position),
  };
}

export type StoryFrame = ReturnType<typeof sampleStory>;

// One scroll-owned playhead. Subscribers mutate DOM/Three refs, not React per frame.
export function createStoryController() {
  let frame = sampleStory(0);
  const listeners = new Set<(value: StoryFrame) => void>();
  return {
    get: () => frame,
    navigate: (() => {}) as (index: number) => void,
    update(progress: number) {
      frame = sampleStory(progress);
      listeners.forEach(listener => listener(frame));
    },
    subscribe(listener: (value: StoryFrame) => void) {
      listeners.add(listener);
      listener(frame);
      return () => { listeners.delete(listener); };
    },
  };
}

export type StoryController = ReturnType<typeof createStoryController>;

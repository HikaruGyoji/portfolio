import React, { createContext, useContext, useState, useSyncExternalStore } from 'react';

interface MotionContextType {
  /** False for visitors who prefer less motion, or whose browser cannot draw the sky. */
  moving: boolean;
  giveUp: () => void;
}

const MotionContext = createContext<MotionContextType | undefined>(undefined);

const supported = () => {
  try {
    return 'DecompressionStream' in window && !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const watchLessMotion = (changed: () => void) => {
  lessMotion.addEventListener('change', changed);
  return () => lessMotion.removeEventListener('change', changed);
};

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [possible, setPossible] = useState(supported);
  const still = useSyncExternalStore(watchLessMotion, () => lessMotion.matches);

  return (
    <MotionContext.Provider value={{ moving: possible && !still, giveUp: () => setPossible(false) }}>
      {children}
    </MotionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMotion() {
  const context = useContext(MotionContext);
  if (context === undefined) throw new Error('useMotion must be used within a MotionProvider');
  return context;
}

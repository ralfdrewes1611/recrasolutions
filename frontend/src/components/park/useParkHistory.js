import { useCallback, useRef, useState } from 'react';

export const useParkHistory = (initial) => {
  const [project, render] = useState(initial);
  const current = useRef(project), past = useRef([]), future = useRef([]);
  const [version, bump] = useState(0);
  const setProject = useCallback(next => {
    const value = typeof next === 'function' ? next(current.current) : next;
    if (value === current.current) return;
    past.current = [...past.current.slice(-39), current.current]; future.current = [];
    current.current = value; render(value); bump(v => v + 1);
  }, []);
  const reset = useCallback(value => { past.current = []; future.current = []; current.current = value; render(value); bump(v => v + 1); }, []);
  const undo = useCallback(() => {
    if (!past.current.length) return;
    future.current.push(current.current); current.current = past.current.pop(); render(current.current); bump(v => v + 1);
  }, []);
  const redo = useCallback(() => {
    if (!future.current.length) return;
    past.current.push(current.current); current.current = future.current.pop(); render(current.current); bump(v => v + 1);
  }, []);
  return { project, setProject, reset, undo, redo, canUndo: !!past.current.length, canRedo: !!future.current.length, version };
};
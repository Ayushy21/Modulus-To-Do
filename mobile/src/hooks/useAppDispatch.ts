import { useDispatch, useSelector } from 'react-redux';
import type { TypedUseSelectorHook } from 'react-redux';

import type { AppDispatch, RootState } from '../store';

/**
 * Typed replacements for the raw react-redux hooks. Using these everywhere
 * means thunk dispatches and selector results are fully inferred, with no casts
 * at the call sites.
 */
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

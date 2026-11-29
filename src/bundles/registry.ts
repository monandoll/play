import type { BundleConfig } from '../lib/types';
import all from './all';
import fps from './fps';
import bonus from './bonus';
export const BUNDLES: BundleConfig[] = [all, bonus, fps];

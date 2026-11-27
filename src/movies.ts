import type { Vector } from './math';

export const features = [
  { name: 'Adventure', axis: 'X', color: '#ff7c85' },
  { name: 'Comedy', axis: 'Y', color: '#7eacff' },
  { name: 'Drama', axis: 'Z', color: '#64d59f' },
] as const;

export interface Movie {
  id: string;
  name: string;
  description: string;
  vector: Vector;
  color: string;
}

export const movies: readonly Movie[] = [
  { id: 'a', name: 'The Last Ascent', description: 'A mountain rescue tests two estranged friends.', vector: [.9, .5, .7], color: '#c5a2f0' },
  { id: 'b', name: 'Room for Trouble', description: 'Three roommates and one very bad plan.', vector: [.3, .9, .2], color: '#66d4e6' },
  { id: 'c', name: 'After the Rain', description: 'A family finds its way back to each other.', vector: [.2, .3, .95], color: '#f199cb' },
  { id: 'd', name: 'Far From Orbit', description: 'A rookie pilot races to find a way home.', vector: [.95, .15, .35], color: '#9db2cd' },
];

export const defaultPreferences: Vector = [.8, .6, .6];
export const userColor = '#f1f3f7';
export const buildColor = '#aeb4bf';
export const display = (value: number) => value.toFixed(2).replace(/0$/, '');

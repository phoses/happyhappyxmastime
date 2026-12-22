import type { Vec } from '../sim/state';

export const TILE_W = 64;
export const TILE_H = 32;

export const toScreen = (x: number, y: number): Vec => ({ x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) });
export const toTile = (sx: number, sy: number): Vec => ({ x: sx / TILE_W + sy / TILE_H, y: sy / TILE_H - sx / TILE_W });

export interface Camera { x: number; y: number; zoom: number }

export const worldToView = (c: Camera, w: number, h: number, p: Vec): Vec => ({ x: (p.x - c.x) * c.zoom + w / 2, y: (p.y - c.y) * c.zoom + h / 2 });
export const viewToWorld = (c: Camera, w: number, h: number, p: Vec): Vec => ({ x: (p.x - w / 2) / c.zoom + c.x, y: (p.y - h / 2) / c.zoom + c.y });

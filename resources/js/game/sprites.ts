export const TILE = 32;

const SPRITES = ['blue', 'green', 'red', 'purple', 'orange', 'teal'];

export function spriteKey(sprite: string): string {
    return SPRITES.includes(sprite) ? sprite : 'blue';
}

export const FACING_ROWS = { down: 0, left: 1, right: 2, up: 3 } as const;

export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Space {
    id: number;
    slug: string;
    name: string;
    map_path: string;
    spawn_x: number;
    spawn_y: number;
}

export interface Pos {
    x: number;
    y: number;
    facing: Facing;
}

export interface Me extends Pos {
    id: number;
    name: string;
    sprite: string;
}

export interface SavedPosition extends Pos {
    space_id: number;
    user_id: number;
}

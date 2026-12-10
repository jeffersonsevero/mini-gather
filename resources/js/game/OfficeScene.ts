import Phaser from 'phaser';

import { type RemotePos, useOffice } from '../store/office';
import type { Facing, Me } from '../types/space';
import { FACING_ROWS, TILE, spriteKey } from './sprites';

const STEP_MS = 140;
const REMOTE_TWEEN_MS = 100;

interface Avatar {
    container: Phaser.GameObjects.Container;
    body: Phaser.GameObjects.Sprite;
    ring: Phaser.GameObjects.Ellipse;
    sprite: string;
    x: number;
    y: number;
}

type Direction = { dx: number; dy: number; facing: Facing };

export class OfficeScene extends Phaser.Scene {
    private walls!: Phaser.Tilemaps.TilemapLayer;
    private me!: Avatar;
    private others = new Map<string, Avatar>();
    private stepping = false;
    private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
    private unsubscribe?: () => void;

    constructor(
        private readonly mapUrl: string,
        private readonly start: Me,
    ) {
        super('office');
    }

    preload() {
        const base = this.mapUrl.slice(0, this.mapUrl.lastIndexOf('/') + 1);

        this.load.once(
            'filecomplete-tilemapJSON-map',
            (_key: string, _type: string, data: { tilesets: { name: string; image: string }[] }) => {
                for (const tileset of data.tilesets) this.load.image(`tiles-${tileset.name}`, base + tileset.image);
            },
        );
        this.load.tilemapTiledJSON('map', this.mapUrl);
        this.loadSprite(this.start.sprite);
    }

    create() {
        const map = this.make.tilemap({ key: 'map' });
        const tilesets = map.tilesets.map((tileset) => map.addTilesetImage(tileset.name, `tiles-${tileset.name}`)!);

        map.createLayer('ground', tilesets);
        this.walls = map.createLayer('walls', tilesets)!;

        this.me = this.createAvatar(this.start.sprite, this.start.name, this.start.x, this.start.y, true);
        this.face(this.me, this.start.facing, false);

        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.cameras.main.startFollow(this.me.container, true, 0.2, 0.2);
        this.cameras.main.setRoundPixels(true);

        const keyboard = this.input.keyboard!;
        this.keys = {
            up: keyboard.addKey('UP', false),
            down: keyboard.addKey('DOWN', false),
            left: keyboard.addKey('LEFT', false),
            right: keyboard.addKey('RIGHT', false),
            w: keyboard.addKey('W', false),
            a: keyboard.addKey('A', false),
            s: keyboard.addKey('S', false),
            d: keyboard.addKey('D', false),
        };

        this.syncOthers();
        this.unsubscribe = useOffice.subscribe(() => this.syncOthers());
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
        this.events.once(Phaser.Scenes.Events.DESTROY, () => this.unsubscribe?.());
    }

    update() {
        if (this.stepping) return;

        const direction = this.heldDirection();
        if (!direction) return;

        const x = this.me.x + direction.dx;
        const y = this.me.y + direction.dy;

        if (!this.isWalkable(x, y)) {
            this.face(this.me, direction.facing, false);
            useOffice.getState().moveMe({ x: this.me.x, y: this.me.y, facing: direction.facing }, false);
            return;
        }

        this.step(x, y, direction.facing);
    }

    private step(x: number, y: number, facing: Facing) {
        this.stepping = true;
        this.me.x = x;
        this.me.y = y;
        this.face(this.me, facing, true);
        useOffice.getState().moveMe({ x, y, facing }, true);

        this.tweens.add({
            targets: this.me.container,
            x: x * TILE + TILE / 2,
            y: y * TILE + TILE / 2,
            duration: STEP_MS,
            onComplete: () => {
                this.stepping = false;
                if (!this.heldDirection()) {
                    this.face(this.me, facing, false);
                    useOffice.getState().moveMe({ x, y, facing }, false);
                }
            },
        });
    }

    private heldDirection(): Direction | null {
        const k = this.keys;
        if (k.left.isDown || k.a.isDown) return { dx: -1, dy: 0, facing: 'left' };
        if (k.right.isDown || k.d.isDown) return { dx: 1, dy: 0, facing: 'right' };
        if (k.up.isDown || k.w.isDown) return { dx: 0, dy: -1, facing: 'up' };
        if (k.down.isDown || k.s.isDown) return { dx: 0, dy: 1, facing: 'down' };
        return null;
    }

    private isWalkable(x: number, y: number): boolean {
        const layer = this.walls.layer;
        if (x < 0 || y < 0 || x >= layer.width || y >= layer.height) return false;
        return !this.walls.hasTileAt(x, y);
    }

    private syncOthers() {
        if (!this.me) return;

        const { members, others, nearby } = useOffice.getState();

        for (const [id, avatar] of this.others) {
            if (!members.has(id) || !others.has(id)) {
                avatar.container.destroy();
                this.others.delete(id);
            }
        }

        for (const [id, pos] of others) {
            const member = members.get(id);
            if (!member) continue;

            const avatar = this.others.get(id) ?? this.addOther(id, member.sprite, member.name, pos);
            if (!avatar) continue;

            this.moveOther(avatar, pos);
            avatar.ring.setVisible(nearby.has(id));
        }
    }

    private addOther(id: string, sprite: string, name: string, pos: RemotePos): Avatar | null {
        if (!this.textures.exists(spriteKey(sprite))) {
            this.loadSprite(sprite);
            this.load.once(Phaser.Loader.Events.COMPLETE, () => this.syncOthers());
            this.load.start();
            return null;
        }

        const avatar = this.createAvatar(sprite, name, pos.x, pos.y, false);
        this.others.set(id, avatar);
        return avatar;
    }

    private moveOther(avatar: Avatar, pos: RemotePos) {
        this.face(avatar, pos.facing, pos.moving);

        if (avatar.x === pos.x && avatar.y === pos.y) return;

        avatar.x = pos.x;
        avatar.y = pos.y;
        this.tweens.killTweensOf(avatar.container);
        this.tweens.add({
            targets: avatar.container,
            x: pos.x * TILE + TILE / 2,
            y: pos.y * TILE + TILE / 2,
            duration: REMOTE_TWEEN_MS,
        });
    }

    private createAvatar(sprite: string, name: string, x: number, y: number, isMe: boolean): Avatar {
        const key = spriteKey(sprite);
        this.ensureAnimations(key);

        const ring = this.add.ellipse(0, 12, 30, 12).setStrokeStyle(2, 0x22c55e).setVisible(false);
        const body = this.add.sprite(0, 0, key, 0);
        const label = this.add
            .text(0, -22, name, {
                fontFamily: 'sans-serif',
                fontSize: '11px',
                color: isMe ? '#fde68a' : '#ffffff',
                backgroundColor: 'rgba(15,23,42,0.7)',
                padding: { x: 3, y: 1 },
            })
            .setOrigin(0.5, 1)
            .setResolution(2);

        const container = this.add.container(x * TILE + TILE / 2, y * TILE + TILE / 2, [ring, body, label]);
        container.setDepth(isMe ? 2 : 1);

        return { container, body, ring, sprite: key, x, y };
    }

    private face(avatar: Avatar, facing: Facing, moving: boolean) {
        const row = FACING_ROWS[facing];
        if (moving) {
            avatar.body.anims.play(`${avatar.sprite}-walk-${facing}`, true);
        } else {
            avatar.body.anims.stop();
            avatar.body.setFrame(row * 3);
        }
    }

    private loadSprite(sprite: string) {
        const key = spriteKey(sprite);
        if (this.textures.exists(key)) return;
        this.load.spritesheet(key, `/sprites/${key}.png`, { frameWidth: TILE, frameHeight: TILE });
    }

    private ensureAnimations(key: string) {
        for (const [facing, row] of Object.entries(FACING_ROWS)) {
            const name = `${key}-walk-${facing}`;
            if (this.anims.exists(name)) continue;
            this.anims.create({
                key: name,
                frames: this.anims.generateFrameNumbers(key, { frames: [row * 3 + 1, row * 3, row * 3 + 2, row * 3] }),
                frameRate: 10,
                repeat: -1,
            });
        }
    }
}

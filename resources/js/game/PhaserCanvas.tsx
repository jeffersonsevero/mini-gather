import Phaser from 'phaser';
import { useEffect, useRef } from 'react';

import type { Me } from '../types/space';
import { OfficeScene } from './OfficeScene';

interface Props {
    mapUrl: string;
    me: Me;
}

export default function PhaserCanvas({ mapUrl, me }: Props) {
    const parent = useRef<HTMLDivElement>(null);
    const start = useRef(me);

    useEffect(() => {
        const game = new Phaser.Game({
            type: Phaser.AUTO,
            parent: parent.current!,
            backgroundColor: '#0f172a',
            pixelArt: true,
            scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
            scene: new OfficeScene(mapUrl, start.current),
        });

        return () => game.destroy(true);
    }, [mapUrl]);

    return <div ref={parent} className="h-full w-full" />;
}

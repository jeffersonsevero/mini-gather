import { useEffect } from 'react';

import { xsrfHeaders } from '../lib/xsrf';
import { useOffice } from '../store/office';
import type { Pos } from '../types/space';

const SAVE_EVERY_MS = 10_000;

export function useSavePosition(spaceId: number) {
    useEffect(() => {
        const url = `/spaces/${spaceId}/position`;
        let saved = key(useOffice.getState().me);

        const save = (keepalive: boolean) => {
            const me = useOffice.getState().me;
            if (!me || key(me) === saved) return;
            saved = key(me);

            void fetch(url, {
                method: 'PUT',
                keepalive,
                credentials: 'same-origin',
                headers: xsrfHeaders(),
                body: JSON.stringify({ x: me.x, y: me.y, facing: me.facing }),
            });
        };

        const timer = window.setInterval(() => save(false), SAVE_EVERY_MS);
        const onPageHide = () => save(true);
        window.addEventListener('pagehide', onPageHide);

        return () => {
            window.clearInterval(timer);
            window.removeEventListener('pagehide', onPageHide);
            save(true);
        };
    }, [spaceId]);
}

function key(pos: Pos | null): string {
    return pos ? `${pos.x},${pos.y},${pos.facing}` : '';
}

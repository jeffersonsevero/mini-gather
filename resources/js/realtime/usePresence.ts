import { useEchoPresence } from '@laravel/echo-react';
import { useEffect } from 'react';

import { type Member, type RemotePos, useOffice } from '../store/office';

const SEND_EVERY_MS = 100;

interface WhisperMeta {
    user_id?: string;
}

export function usePresence(spaceId: number) {
    const { channel } = useEchoPresence(`space.${spaceId}`);

    useEffect(() => {
        const presence = channel();
        if (!presence) return;

        const store = useOffice.getState;

        let lastSent = '';
        let lastAt = 0;
        let pending: number | undefined;

        const sendPos = (force = false) => {
            const { me, moving } = store();
            if (!me) return;

            const payload: RemotePos = { x: me.x, y: me.y, facing: me.facing, moving };
            const key = JSON.stringify(payload);
            if (!force && key === lastSent) return;

            const wait = lastAt + SEND_EVERY_MS - Date.now();
            if (!force && wait > 0) {
                pending ??= window.setTimeout(() => {
                    pending = undefined;
                    sendPos();
                }, wait);
                return;
            }

            lastSent = key;
            lastAt = Date.now();
            presence.whisper('pos', payload);
        };

        presence
            .here((members: Member[]) => {
                store().setMembers(members);
                sendPos(true);
            })
            .joining((member: Member) => {
                store().addMember(member);
                sendPos(true);
            })
            .leaving((member: Member) => store().removeMember(String(member.id)))
            .listenForWhisper('pos', (pos: RemotePos, meta?: WhisperMeta) => {
                const id = senderId(meta);
                if (id && isPos(pos)) store().setPosition(id, pos);
            });

        const unsubscribe = useOffice.subscribe((state, previous) => {
            if (state.me !== previous.me || state.moving !== previous.moving) sendPos();
        });

        return () => {
            unsubscribe();
            window.clearTimeout(pending);
            presence.stopListeningForWhisper('pos');
        };
    }, [channel]);
}

// Reverb stamps presence whispers with the sender's member id; never trust an id in the payload...
function senderId(meta?: WhisperMeta): string | null {
    return meta?.user_id ? String(meta.user_id) : null;
}

function isPos(value: RemotePos): boolean {
    return (
        Number.isInteger(value?.x) &&
        Number.isInteger(value?.y) &&
        ['up', 'down', 'left', 'right'].includes(value?.facing) &&
        typeof value?.moving === 'boolean'
    );
}

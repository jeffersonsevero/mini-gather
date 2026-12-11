import { useEchoPresence } from '@laravel/echo-react';
import { useEffect } from 'react';

import { type Member, type RemotePos, useOffice } from '../store/office';

const SEND_EVERY_MS = 100;

interface WhisperMeta {
    user_id?: string;
}

type PosWhisper = RemotePos & { id?: string };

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

            const payload: PosWhisper = { id: String(me.id), x: me.x, y: me.y, facing: me.facing, moving };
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
            .listenForWhisper('pos', (whisper: PosWhisper, meta?: WhisperMeta) => {
                const id = senderId(whisper, meta);
                if (!id || !isPos(whisper)) return;

                const { x, y, facing, moving } = whisper;
                store().setPosition(id, { x, y, facing, moving });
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

// The local reverb:start stamps presence whispers with the sender's member id, but Laravel Cloud's
// managed Reverb does not. There we fall back to the id in the payload, accepted only for a member
// currently present on the channel, so it can't conjure avatars for people who aren't here.
function senderId(whisper: PosWhisper, meta?: WhisperMeta): string | null {
    if (meta?.user_id) return String(meta.user_id);

    const id = typeof whisper?.id === 'string' ? whisper.id : null;
    return id && useOffice.getState().members.has(id) ? id : null;
}

function isPos(value: RemotePos): boolean {
    return (
        Number.isInteger(value?.x) &&
        Number.isInteger(value?.y) &&
        ['up', 'down', 'left', 'right'].includes(value?.facing) &&
        typeof value?.moving === 'boolean'
    );
}

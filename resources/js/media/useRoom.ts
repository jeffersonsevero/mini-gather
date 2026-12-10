import { Room, RoomEvent, type RemoteTrackPublication, type RemoteParticipant } from 'livekit-client';
import { useEffect, useReducer, useState } from 'react';

import { useOffice } from '../store/office';
import { xsrfHeaders } from '../lib/xsrf';
import { updateSubscriptions } from './proximity';

export interface MediaRoom {
    room: Room | null;
    error: string | null;
    version: number;
}

const REFRESH_EVENTS = [
    RoomEvent.ParticipantConnected,
    RoomEvent.ParticipantDisconnected,
    RoomEvent.TrackSubscribed,
    RoomEvent.TrackUnsubscribed,
    RoomEvent.TrackMuted,
    RoomEvent.TrackUnmuted,
    RoomEvent.LocalTrackPublished,
    RoomEvent.LocalTrackUnpublished,
    RoomEvent.AudioPlaybackStatusChanged,
    RoomEvent.ConnectionStateChanged,
] as const;

export function useRoom(spaceId: number): MediaRoom {
    const [room, setRoom] = useState<Room | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [version, refresh] = useReducer((n: number) => n + 1, 0);

    useEffect(() => {
        const room = new Room({ adaptiveStream: true, dynacast: true });
        let cancelled = false;

        const sync = () => updateSubscriptions(room);
        const onPublished = (publication: RemoteTrackPublication, participant: RemoteParticipant) => {
            publication.setSubscribed(useOffice.getState().nearby.has(participant.identity));
            refresh();
        };

        for (const event of REFRESH_EVENTS) room.on(event, refresh);
        room.on(RoomEvent.ParticipantConnected, sync);
        room.on(RoomEvent.TrackPublished, onPublished);

        const unsubscribe = useOffice.subscribe((state, previous) => {
            if (state.me !== previous.me || state.others !== previous.others) sync();
            if (state.nearby !== previous.nearby) refresh();
        });

        void (async () => {
            try {
                const response = await fetch(`/spaces/${spaceId}/media-token`, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: xsrfHeaders(),
                });
                if (!response.ok) throw new Error(`Não foi possível entrar na sala de mídia (${response.status}).`);
                const { url, token } = (await response.json()) as { url: string; token: string };

                await room.connect(url, token, { autoSubscribe: false });
                if (cancelled) return;

                setRoom(room);
                sync();

                await Promise.allSettled([
                    room.localParticipant.setMicrophoneEnabled(true),
                    room.localParticipant.setCameraEnabled(true),
                ]);
            } catch (reason) {
                if (!cancelled) setError(reason instanceof Error ? reason.message : String(reason));
            }
        })();

        return () => {
            cancelled = true;
            unsubscribe();
            room.removeAllListeners();
            void room.disconnect();
            setRoom(null);
        };
    }, [spaceId]);

    return { room, error, version };
}

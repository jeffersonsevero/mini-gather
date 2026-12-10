import type { Room } from 'livekit-client';

import { useOffice } from '../store/office';

export const ENTER = 3; // tiles: start subscribing
export const LEAVE = 4; // tiles: stop; the gap keeps video from flickering at the edge

export function updateSubscriptions(room: Room) {
    const { me, others, nearby, setNear } = useOffice.getState();
    if (!me) return;

    for (const participant of room.remoteParticipants.values()) {
        const pos = others.get(participant.identity);
        const wasNear = nearby.has(participant.identity);
        const distance = pos ? Math.hypot(pos.x - me.x, pos.y - me.y) : Infinity;
        const near = wasNear ? distance <= LEAVE : distance <= ENTER;

        if (near !== wasNear) setNear(participant.identity, near);
        for (const publication of participant.trackPublications.values()) {
            if (publication.isSubscribed !== near) publication.setSubscribed(near);
        }
    }
}

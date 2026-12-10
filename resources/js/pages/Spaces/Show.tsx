import { Head, Link } from '@inertiajs/react';
import type { Participant } from 'livekit-client';
import { useEffect, useState } from 'react';

import MediaControls from '../../components/MediaControls';
import ScreenStage from '../../components/ScreenStage';
import VideoBubbles from '../../components/VideoBubbles';
import PhaserCanvas from '../../game/PhaserCanvas';
import { useSavePosition } from '../../game/useSavePosition';
import { useRoom } from '../../media/useRoom';
import { usePresence } from '../../realtime/usePresence';
import { useOffice } from '../../store/office';
import type { Me, SavedPosition, Space } from '../../types/space';

interface Props {
    space: Space;
    map_url: string;
    me: Me;
    positions: SavedPosition[];
    can_manage: boolean;
}

export default function Show({ space, map_url, me, can_manage }: Props) {
    const ready = useOffice((state) => state.me !== null);

    useEffect(() => {
        useOffice.getState().enter(me);
        return () => useOffice.getState().leave();
    }, [me]);

    return (
        <>
            <Head title={space.name} />

            <div className="flex h-screen flex-col bg-slate-900 text-white">
                <header className="flex items-center justify-between px-4 py-2">
                    <Link href="/spaces" className="text-sm text-slate-300 underline">
                        Espaços
                    </Link>
                    <h1 className="font-semibold">{space.name}</h1>
                    <div className="flex items-center gap-4 text-sm text-slate-300">
                        {can_manage && (
                            <Link href={`/spaces/${space.id}/members`} className="underline">
                                Membros
                            </Link>
                        )}
                        <span>{me.name}</span>
                    </div>
                </header>

                <main className="relative min-h-0 flex-1 overflow-hidden">
                    {ready && <Office space={space} mapUrl={map_url} me={me} />}
                </main>
            </div>
        </>
    );
}

function Office({ space, mapUrl, me }: { space: Space; mapUrl: string; me: Me }) {
    useSavePosition(space.id);
    usePresence(space.id);
    const { room, error } = useRoom(space.id);
    const [stage, setStage] = useState<Participant | null>(null);

    return (
        <>
            <PhaserCanvas mapUrl={mapUrl} me={me} />

            {error && (
                <p className="absolute top-2 left-1/2 -translate-x-1/2 rounded bg-red-700/90 px-3 py-1 text-sm">
                    {error}
                </p>
            )}

            {room && (
                <>
                    <VideoBubbles room={room} onOpenScreen={setStage} />
                    <MediaControls room={room} />
                    {stage && <ScreenStage participant={stage} onClose={() => setStage(null)} />}
                </>
            )}
        </>
    );
}

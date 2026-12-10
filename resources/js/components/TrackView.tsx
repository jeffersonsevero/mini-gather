import type { Track } from 'livekit-client';
import { useEffect, useRef } from 'react';

interface Props {
    track: Track;
    className?: string;
    muted?: boolean;
}

export function TrackView({ track, className, muted }: Props) {
    const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        track.attach(element);
        return () => {
            track.detach(element);
        };
    }, [track]);

    if (track.kind === 'audio') return <audio ref={ref} autoPlay />;

    return <video ref={ref} className={className} autoPlay playsInline muted={muted} />;
}

import { type Participant, type Room, Track } from 'livekit-client';

import { useOffice } from '../store/office';
import { TrackView } from './TrackView';

interface Props {
    room: Room;
    onOpenScreen: (participant: Participant) => void;
}

export default function VideoBubbles({ room, onOpenScreen }: Props) {
    const nearby = useOffice((state) => state.nearby);
    const near = [...room.remoteParticipants.values()].filter((p) => nearby.has(p.identity));

    return (
        <div className="pointer-events-none absolute inset-x-0 top-2 flex flex-wrap justify-center gap-3 px-4">
            <Bubble participant={room.localParticipant} label="Você" isLocal onOpenScreen={onOpenScreen} />
            {near.map((participant) => (
                <Bubble key={participant.identity} participant={participant} onOpenScreen={onOpenScreen} />
            ))}
        </div>
    );
}

interface BubbleProps {
    participant: Participant;
    label?: string;
    isLocal?: boolean;
    onOpenScreen: (participant: Participant) => void;
}

function Bubble({ participant, label, isLocal = false, onOpenScreen }: BubbleProps) {
    const camera = participant.getTrackPublication(Track.Source.Camera);
    const microphone = participant.getTrackPublication(Track.Source.Microphone);
    const screen = participant.getTrackPublication(Track.Source.ScreenShare);
    const screenAudio = participant.getTrackPublication(Track.Source.ScreenShareAudio);

    return (
        <div className="pointer-events-auto flex flex-col items-center gap-1">
            <div className="relative h-24 w-32 overflow-hidden rounded-xl bg-slate-800 ring-2 ring-emerald-500/70">
                {camera?.track && !camera.isMuted ? (
                    <TrackView
                        track={camera.track}
                        muted
                        className={`h-full w-full object-cover ${isLocal ? '-scale-x-100' : ''}`}
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-2xl font-semibold text-slate-400">
                        {(participant.name || '?').slice(0, 1).toUpperCase()}
                    </div>
                )}

                {!isLocal && microphone?.track && <TrackView track={microphone.track} />}
                {!isLocal && screenAudio?.track && <TrackView track={screenAudio.track} />}

                {screen?.track && (
                    <button
                        type="button"
                        onClick={() => onOpenScreen(participant)}
                        className="absolute right-1 bottom-1 h-10 w-14 overflow-hidden rounded border border-white/60 bg-black"
                        title="Ampliar tela"
                    >
                        <TrackView track={screen.track} muted className="h-full w-full object-contain" />
                    </button>
                )}

                {(!microphone || microphone.isMuted) && (
                    <span className="absolute top-1 left-1 rounded bg-red-600/90 px-1 text-[10px]">mudo</span>
                )}
            </div>
            <span className="rounded bg-slate-900/70 px-2 text-xs">{label ?? participant.name}</span>
        </div>
    );
}

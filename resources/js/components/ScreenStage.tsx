import { type Participant, Track } from 'livekit-client';

import { TrackView } from './TrackView';

interface Props {
    participant: Participant;
    onClose: () => void;
}

export default function ScreenStage({ participant, onClose }: Props) {
    const screen = participant.getTrackPublication(Track.Source.ScreenShare);
    if (!screen?.track) return null;

    return (
        <div className="absolute inset-0 z-20 flex flex-col bg-black/90 p-4">
            <div className="flex items-center justify-between pb-2 text-sm">
                <span>Tela de {participant.name}</span>
                <button type="button" onClick={onClose} className="rounded bg-slate-700 px-3 py-1 hover:bg-slate-600">
                    Fechar
                </button>
            </div>
            <TrackView track={screen.track} muted className="min-h-0 flex-1 object-contain" />
        </div>
    );
}

import type { Room } from 'livekit-client';
import { useState } from 'react';

interface Props {
    room: Room;
}

const canShareScreen =
    typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function';

export default function MediaControls({ room }: Props) {
    const local = room.localParticipant;
    const [error, setError] = useState<string | null>(null);

    const toggle = (action: () => Promise<unknown>) => () => {
        setError(null);
        action().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)));
    };

    return (
        <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2">
            {error && <p className="rounded bg-red-700/90 px-3 py-1 text-sm">{error}</p>}
            {!room.canPlaybackAudio && (
                <button
                    type="button"
                    onClick={() => void room.startAudio()}
                    className="rounded-full bg-amber-500 px-4 py-2 text-sm font-medium text-slate-900"
                >
                    Ativar áudio
                </button>
            )}
            <div className="flex items-center gap-2 rounded-full bg-slate-800/90 p-2 shadow-lg">
                <Toggle
                    on={local.isMicrophoneEnabled}
                    label={local.isMicrophoneEnabled ? 'Mic ligado' : 'Mic desligado'}
                    onClick={toggle(() => local.setMicrophoneEnabled(!local.isMicrophoneEnabled))}
                />
                <Toggle
                    on={local.isCameraEnabled}
                    label={local.isCameraEnabled ? 'Câmera ligada' : 'Câmera desligada'}
                    onClick={toggle(() => local.setCameraEnabled(!local.isCameraEnabled))}
                />
                {canShareScreen && (
                    <Toggle
                        on={local.isScreenShareEnabled}
                        label={local.isScreenShareEnabled ? 'Parar tela' : 'Compartilhar tela'}
                        onClick={toggle(() =>
                            local.setScreenShareEnabled(!local.isScreenShareEnabled, { audio: true }),
                        )}
                    />
                )}
            </div>
            <p className="text-xs text-slate-400">Use fones de ouvido para evitar eco.</p>
        </div>
    );
}

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-full px-4 py-2 text-sm font-medium ${on ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-600 hover:bg-slate-500'}`}
        >
            {label}
        </button>
    );
}

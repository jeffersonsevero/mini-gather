import { create } from 'zustand';

import type { Me, Pos } from '../types/space';

export interface Member {
    id: number;
    name: string;
    sprite: string;
}

export interface RemotePos extends Pos {
    moving: boolean;
}

interface OfficeState {
    me: Me | null;
    moving: boolean;
    members: Map<string, Member>;
    others: Map<string, RemotePos>;
    nearby: Set<string>;
    enter: (me: Me) => void;
    leave: () => void;
    moveMe: (pos: Pos, moving: boolean) => void;
    setMembers: (members: Member[]) => void;
    addMember: (member: Member) => void;
    removeMember: (id: string) => void;
    setPosition: (id: string, pos: RemotePos) => void;
    setNear: (id: string, near: boolean) => void;
}

export const useOffice = create<OfficeState>()((set, get) => ({
    me: null,
    moving: false,
    members: new Map(),
    others: new Map(),
    nearby: new Set(),

    enter: (me) => set({ me, moving: false, members: new Map(), others: new Map(), nearby: new Set() }),

    leave: () => set({ me: null, members: new Map(), others: new Map(), nearby: new Set() }),

    moveMe: (pos, moving) => {
        const me = get().me;
        if (me) set({ me: { ...me, ...pos }, moving });
    },

    setMembers: (members) => {
        const myId = String(get().me?.id);
        set({ members: new Map(members.filter((m) => String(m.id) !== myId).map((m) => [String(m.id), m])) });
    },

    addMember: (member) => {
        if (String(member.id) === String(get().me?.id)) return;
        set({ members: new Map(get().members).set(String(member.id), member) });
    },

    removeMember: (id) => {
        const members = new Map(get().members);
        const others = new Map(get().others);
        const nearby = new Set(get().nearby);
        members.delete(id);
        others.delete(id);
        nearby.delete(id);
        set({ members, others, nearby });
    },

    setPosition: (id, pos) => {
        if (id === String(get().me?.id)) return;
        set({ others: new Map(get().others).set(id, pos) });
    },

    setNear: (id, near) => {
        const nearby = new Set(get().nearby);
        if (near) nearby.add(id);
        else nearby.delete(id);
        set({ nearby });
    },
}));

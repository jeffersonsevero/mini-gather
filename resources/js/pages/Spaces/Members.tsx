import { Form, Head, Link, usePage } from '@inertiajs/react';

import type { Space } from '../../types/space';

interface Member {
    id: number;
    name: string;
    email: string;
    join: { role: 'owner' | 'member' };
}

interface Props {
    space: Space;
    members: Member[];
    me: number;
}

interface Created {
    email: string;
    password: string;
}

function isCreated(value: unknown): value is Created {
    return typeof value === 'object' && value !== null && 'email' in value && 'password' in value;
}

export default function Members({ space, members, me }: Props) {
    const { created } = usePage().flash;
    const { errors } = usePage().props as { errors?: Record<string, string> };

    return (
        <>
            <Head title={`Membros · ${space.name}`} />

            <div className="min-h-screen bg-slate-100 p-6">
                <main className="mx-auto flex max-w-2xl flex-col gap-6">
                    <header className="flex items-center justify-between">
                        <h1 className="text-2xl font-semibold text-slate-900">Membros de {space.name}</h1>
                        <Link href={`/spaces/${space.slug}`} className="text-sm text-slate-600 underline">
                            Voltar ao espaço
                        </Link>
                    </header>

                    {isCreated(created) && (
                        <div
                            role="status"
                            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
                        >
                            Conta criada para <strong>{created.email}</strong>. Senha temporária:{' '}
                            <code className="rounded bg-white px-1 font-mono">{created.password}</code>
                            <p className="mt-1">
                                Ela só aparece agora. Envie para a pessoa e peça que troque a senha no primeiro acesso.
                            </p>
                        </div>
                    )}

                    {errors?.member && <p className="text-sm text-red-600">{errors.member}</p>}

                    <Form
                        action={`/spaces/${space.id}/members`}
                        method="post"
                        resetOnSuccess
                        className="flex flex-col gap-3 rounded-xl bg-white p-5 shadow sm:flex-row sm:items-start"
                    >
                        {({ errors, processing }) => (
                            <>
                                <label className="flex flex-1 flex-col gap-1 text-sm text-slate-700">
                                    Nome
                                    <input
                                        name="name"
                                        required
                                        className="rounded-md border border-slate-300 px-3 py-2"
                                    />
                                    {errors.name && <span className="text-red-600">{errors.name}</span>}
                                </label>
                                <label className="flex flex-1 flex-col gap-1 text-sm text-slate-700">
                                    E-mail
                                    <input
                                        name="email"
                                        type="email"
                                        required
                                        className="rounded-md border border-slate-300 px-3 py-2"
                                    />
                                    {errors.email && <span className="text-red-600">{errors.email}</span>}
                                </label>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50 sm:mt-6"
                                >
                                    Adicionar
                                </button>
                            </>
                        )}
                    </Form>

                    <ul className="divide-y divide-slate-200 rounded-xl bg-white shadow">
                        {members.map((member) => (
                            <li key={member.id} className="flex items-center justify-between gap-4 p-4">
                                <div>
                                    <p className="font-medium text-slate-900">{member.name}</p>
                                    <p className="text-sm text-slate-500">
                                        {member.email} · {member.join.role === 'owner' ? 'dono' : 'membro'}
                                    </p>
                                </div>
                                {member.id !== me && (
                                    <Form action={`/spaces/${space.id}/members/${member.id}`} method="delete">
                                        <button type="submit" className="text-sm text-red-600 underline">
                                            Remover
                                        </button>
                                    </Form>
                                )}
                            </li>
                        ))}
                    </ul>
                </main>
            </div>
        </>
    );
}

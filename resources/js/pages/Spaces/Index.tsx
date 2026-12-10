import { Form, Head, Link } from '@inertiajs/react';

import type { Space } from '../../types/space';

interface Props {
    spaces: Space[];
}

export default function Index({ spaces }: Props) {
    return (
        <>
            <Head title="Espaços" />

            <div className="min-h-screen bg-slate-100 p-6">
                <main className="mx-auto flex max-w-2xl flex-col gap-6">
                    <header className="flex items-center justify-between">
                        <h1 className="text-2xl font-semibold text-slate-900">Seus espaços</h1>
                        <div className="flex items-center gap-4">
                            <Link href="/settings/password" className="text-sm text-slate-600 underline">
                                Trocar senha
                            </Link>
                            <Form action="/logout" method="post">
                                <button type="submit" className="text-sm text-slate-600 underline">
                                    Sair
                                </button>
                            </Form>
                        </div>
                    </header>

                    {spaces.length === 0 ? (
                        <p className="text-slate-600">Você ainda não participa de nenhum espaço.</p>
                    ) : (
                        <ul className="flex flex-col gap-3">
                            {spaces.map((space) => (
                                <li key={space.id}>
                                    <Link
                                        href={`/spaces/${space.slug}`}
                                        className="block rounded-xl bg-white p-5 font-medium text-slate-900 shadow hover:bg-indigo-50"
                                    >
                                        {space.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </main>
            </div>
        </>
    );
}

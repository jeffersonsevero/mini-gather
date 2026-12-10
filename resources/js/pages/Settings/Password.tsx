import { Form, Head, Link, usePage } from '@inertiajs/react';

export default function Password() {
    const { status } = usePage().flash;

    return (
        <>
            <Head title="Trocar senha" />

            <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
                <Form
                    action="/settings/password"
                    method="put"
                    resetOnSuccess
                    resetOnError
                    className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-white p-8 shadow"
                >
                    {({ errors, processing }) => (
                        <>
                            <h1 className="text-xl font-semibold text-slate-900">Trocar senha</h1>

                            {typeof status === 'string' && (
                                <p role="status" className="text-sm text-emerald-700">
                                    {status}
                                </p>
                            )}

                            <Field label="Senha atual" name="current_password" error={errors.current_password} />
                            <Field label="Nova senha" name="password" error={errors.password} />
                            <Field label="Confirme a nova senha" name="password_confirmation" />

                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
                            >
                                Salvar
                            </button>

                            <Link href="/spaces" className="text-center text-sm text-slate-600 underline">
                                Voltar
                            </Link>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

function Field({ label, name, error }: { label: string; name: string; error?: string }) {
    return (
        <label className="flex flex-col gap-1 text-sm text-slate-700">
            {label}
            <input
                type="password"
                name={name}
                required
                autoComplete={name === 'current_password' ? 'current-password' : 'new-password'}
                className="rounded-md border border-slate-300 px-3 py-2"
            />
            {error && <span className="text-red-600">{error}</span>}
        </label>
    );
}

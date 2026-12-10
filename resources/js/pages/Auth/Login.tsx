import { Form, Head } from '@inertiajs/react';

export default function Login() {
    return (
        <>
            <Head title="Entrar" />

            <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
                <Form
                    action="/login"
                    method="post"
                    resetOnError={['password']}
                    className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-white p-8 shadow"
                >
                    {({ errors, processing }) => (
                        <>
                            <h1 className="text-xl font-semibold text-slate-900">Mini-Gather</h1>

                            <label className="flex flex-col gap-1 text-sm text-slate-700">
                                E-mail
                                <input
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    autoFocus
                                    required
                                    className="rounded-md border border-slate-300 px-3 py-2"
                                />
                                {errors.email && <span className="text-red-600">{errors.email}</span>}
                            </label>

                            <label className="flex flex-col gap-1 text-sm text-slate-700">
                                Senha
                                <input
                                    type="password"
                                    name="password"
                                    autoComplete="current-password"
                                    required
                                    className="rounded-md border border-slate-300 px-3 py-2"
                                />
                                {errors.password && <span className="text-red-600">{errors.password}</span>}
                            </label>

                            <label className="flex items-center gap-2 text-sm text-slate-700">
                                <input type="checkbox" name="remember" value="1" />
                                Lembrar de mim
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
                            >
                                Entrar
                            </button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

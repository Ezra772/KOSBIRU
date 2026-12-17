import { Form, Link, usePage } from '@inertiajs/react';
import { Camera, Lock } from 'lucide-react';

import type { SharedPageProps } from '../../types/kosbiru';

export default function AdminLogin() {
    const { status } = usePage<SharedPageProps>().props;

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8fc] px-4 py-12 text-[#1a1f36]">
            <div className="w-full max-w-md rounded-xl border border-[#e5e8f0] bg-white p-7 shadow-[0_12px_36px_-14px_rgba(26,31,54,0.12)]">
                <div className="mb-6 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#464e73] text-white">
                        <Camera className="h-5 w-5" />
                    </span>
                    <div>
                        <p className="font-script text-xl leading-none font-semibold text-[#5c658a]">Kos Biru</p>
                        <h1 className="text-xl font-extrabold tracking-tight text-[#1a1f36]">Login Admin CMS</h1>
                    </div>
                </div>

                {typeof status === 'string' && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                        {status}
                    </div>
                )}

                <Form action="/kosbiru/admin/login" method="post" className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            <div>
                                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#4a5168]">
                                    Email Admin
                                </label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    placeholder="admin@kosbiru.local"
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-3.5 py-2.5 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                />
                                {errors.email && (
                                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[#4a5168]">
                                    Kata Sandi
                                </label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-3.5 py-2.5 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                />
                                {errors.password && (
                                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                                )}
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5b6278]">
                                <input
                                    type="checkbox"
                                    name="remember"
                                    className="h-4 w-4 rounded border-[#cfd5e6] text-[#464e73] focus:ring-[#464e73]"
                                />
                                <span>Ingat sesi saya</span>
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#464e73] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#353c5c] disabled:opacity-50"
                            >
                                <Lock className="h-4 w-4" />
                                <span>{processing ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
                            </button>
                        </>
                    )}
                </Form>

                <div className="mt-6 border-t border-[#eef0f6] pt-4 text-center">
                    <Link href="/kosbiru/" className="text-xs font-semibold text-[#464e73] hover:underline">
                        Kembali ke Galeri Publik
                    </Link>
                </div>
            </div>
        </div>
    );
}

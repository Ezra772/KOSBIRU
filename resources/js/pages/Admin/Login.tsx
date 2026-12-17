import { Form, Link, usePage } from '@inertiajs/react';
import { Camera, Lock } from 'lucide-react';

import type { SharedPageProps } from '../../types/kosbiru';

export default function AdminLogin() {
    const { status } = usePage<SharedPageProps>().props;

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#060d1a] px-4 py-12 text-[#f1f5f9]">
            <div className="w-full max-w-md rounded-2xl border border-[#1b325c] bg-[#0b172c] p-7 shadow-2xl">
                <div className="mb-6 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a4a82] bg-[#0f213d] text-[#38bdf8]">
                        <Camera className="h-5 w-5" />
                    </span>
                    <div>
                        <h1 className="font-serif text-2xl text-white">Kos Biru CMS</h1>
                        <p className="text-xs text-[#7fa1d1]">Login khusus pengelola arsip</p>
                    </div>
                </div>

                {typeof status === 'string' && (
                    <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-200">
                        {status}
                    </div>
                )}

                <Form action="/kosbiru/admin/login" method="post" className="space-y-4">
                    {({ errors, processing }) => (
                        <>
                            <div>
                                <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#a3bfe8]">
                                    Email Admin
                                </label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    placeholder="admin@kosbiru.local"
                                    className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3.5 py-2.5 text-sm text-white placeholder:text-[#4e6994] focus:border-[#38bdf8] focus:outline-none"
                                />
                                {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>}
                            </div>

                            <div>
                                <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#a3bfe8]">
                                    Kata Sandi
                                </label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3.5 py-2.5 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                />
                                {errors.password && <p className="mt-1.5 text-xs text-rose-400">{errors.password}</p>}
                            </div>

                            <label className="flex items-center gap-2 text-xs text-[#95b1db]">
                                <input
                                    type="checkbox"
                                    name="remember"
                                    className="h-4 w-4 rounded border-[#27467a] bg-[#061021] text-[#2563eb]"
                                />
                                <span>Ingat sesi saya</span>
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
                            >
                                <Lock className="h-4 w-4" />
                                <span>{processing ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
                            </button>
                        </>
                    )}
                </Form>

                <div className="mt-6 border-t border-[#172b4d] pt-4 text-center">
                    <Link href="/kosbiru/" className="text-xs text-[#7dd3fc] hover:underline">
                        Kembali ke Galeri Publik
                    </Link>
                </div>
            </div>
        </div>
    );
}

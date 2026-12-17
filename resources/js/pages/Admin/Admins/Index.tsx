import { Form, router, usePage } from '@inertiajs/react';
import { Calendar, Mail, ShieldCheck, Trash2, UserPlus } from 'lucide-react';

import AdminLayout from '../../../layouts/AdminLayout';
import { formatDateId } from '../../../lib/format';
import type { SharedPageProps, User } from '../../../types/kosbiru';

interface Props {
    admins: User[];
}

export default function AdminAdminsIndex({ admins }: Props) {
    const { auth } = usePage<SharedPageProps>().props;

    const handleDelete = (admin: User) => {
        if (window.confirm(`Hapus akses admin untuk "${admin.name}" (${admin.email})?`)) {
            router.delete(`/kosbiru/admin/admins/${admin.id}`, { preserveScroll: true });
        }
    };

    return (
        <AdminLayout active="admins" subtitle="Hak akses CMS" title="Kelola Admin">
            <div className="grid items-start gap-6 lg:grid-cols-3">
                <section className="rounded-xl border border-[#e5e8f0] bg-white p-5 shadow-[0_2px_12px_rgba(26,31,54,0.04)] lg:col-span-1">
                    <div className="mb-4 flex items-center gap-2">
                        <UserPlus className="h-4.5 w-4.5 text-[#464e73]" />
                        <h2 className="text-base font-bold text-[#1a1f36]">Tambah Admin Baru</h2>
                    </div>

                    <Form action="/kosbiru/admin/admins" method="post" resetOnSuccess className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-[#4a5168]">
                                        Nama Lengkap
                                    </label>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        required
                                        placeholder="Misal: Budi Santoso"
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.name && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="email"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Email Login
                                    </label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        required
                                        placeholder="nama@kosbiru.local"
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.email && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Kata Sandi (min. 8 karakter)
                                    </label>
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        required
                                        minLength={8}
                                        placeholder="••••••••"
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.password && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password_confirmation"
                                        className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                    >
                                        Konfirmasi Kata Sandi
                                    </label>
                                    <input
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        type="password"
                                        required
                                        minLength={8}
                                        placeholder="••••••••"
                                        className="w-full rounded-lg border border-[#dce0ec] bg-white px-3 py-2 text-sm text-[#1a1f36] placeholder:text-[#9ba1b4] focus:border-[#464e73] focus:outline-none"
                                    />
                                    {errors.password_confirmation && (
                                        <p className="mt-1 text-xs font-medium text-rose-600">
                                            {errors.password_confirmation}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full cursor-pointer rounded-lg bg-[#464e73] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#353c5c] disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Tambah Admin'}
                                </button>
                            </>
                        )}
                    </Form>
                </section>

                <section className="space-y-3 lg:col-span-2">
                    <div className="mb-1 flex items-center justify-between">
                        <h2 className="text-xs font-semibold tracking-wider text-[#7c8399] uppercase">
                            Daftar Admin ({admins.length})
                        </h2>
                    </div>

                    {admins.map((admin) => {
                        const isSelf = auth.user?.id === admin.id;
                        return (
                            <div
                                key={admin.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e5e8f0] bg-white p-4 shadow-[0_2px_10px_rgba(26,31,54,0.03)]"
                            >
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f2f4fa] text-[#464e73]">
                                        <ShieldCheck className="h-5 w-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="truncate text-base font-bold text-[#1a1f36]">{admin.name}</p>
                                            {isSelf && (
                                                <span className="rounded-full border border-[#dce0ec] bg-[#f4f6fb] px-2.5 py-0.5 text-[11px] font-semibold text-[#464e73]">
                                                    Akun Anda
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7c8399]">
                                            <span className="inline-flex items-center gap-1">
                                                <Mail className="h-3 w-3" />
                                                {admin.email}
                                            </span>
                                            {admin.created_at && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Calendar className="h-3 w-3" />
                                                    Ditambahkan {formatDateId(admin.created_at)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {!isSelf && (
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(admin)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>Hapus</span>
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </section>
            </div>
        </AdminLayout>
    );
}

import { Form } from '@inertiajs/react';
import { Save } from 'lucide-react';

import AdminLayout from '../../layouts/AdminLayout';
import type { SiteSettings } from '../../types/kosbiru';

interface Props {
    settings: SiteSettings;
}

export default function AdminSettings({ settings }: Props) {
    return (
        <AdminLayout active="settings" title="Pengaturan Situs">
            <div className="max-w-2xl rounded-2xl border border-[#1a3159] bg-[#0a162b] p-6">
                <Form action="/kosbiru/admin/settings" method="put" className="space-y-5">
                    {({ errors, processing }) => (
                        <>
                            <div>
                                <label
                                    htmlFor="welcome_title"
                                    className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                >
                                    Judul Beranda
                                </label>
                                <input
                                    id="welcome_title"
                                    name="welcome_title"
                                    type="text"
                                    required
                                    defaultValue={settings.welcome_title}
                                    className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3.5 py-2.5 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                />
                                {errors.welcome_title && (
                                    <p className="mt-1 text-xs text-rose-400">{errors.welcome_title}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="welcome_text"
                                    className="mb-1.5 block text-xs font-medium text-[#9cb8e3]"
                                >
                                    Teks Sambutan Beranda
                                </label>
                                <textarea
                                    id="welcome_text"
                                    name="welcome_text"
                                    rows={3}
                                    required
                                    defaultValue={settings.welcome_text}
                                    className="w-full rounded-xl border border-[#203a66] bg-[#061021] px-3.5 py-2.5 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                                />
                                {errors.welcome_text && (
                                    <p className="mt-1 text-xs text-rose-400">{errors.welcome_text}</p>
                                )}
                            </div>

                            <div className="space-y-3 rounded-xl border border-[#182e54] bg-[#071122] p-4">
                                <label className="flex cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        name="allow_download"
                                        defaultChecked={settings.allow_download}
                                        className="mt-0.5 h-4 w-4 rounded border-[#27467a] bg-[#061021] text-[#2563eb]"
                                    />
                                    <div>
                                        <span className="block text-sm font-medium text-white">
                                            Izinkan Pengunjung Mengunduh Foto &amp; Video
                                        </span>
                                        <span className="text-xs text-[#7e9cc7]">
                                            Jika dimatikan, tombol unduh hanya tersedia untuk Admin.
                                        </span>
                                    </div>
                                </label>

                                <label className="flex cursor-pointer items-start gap-3 border-t border-[#142747] pt-3">
                                    <input
                                        type="checkbox"
                                        name="allow_indexing"
                                        defaultChecked={settings.allow_indexing}
                                        className="mt-0.5 h-4 w-4 rounded border-[#27467a] bg-[#061021] text-[#2563eb]"
                                    />
                                    <div>
                                        <span className="block text-sm font-medium text-white">
                                            Izinkan Mesin Pencari Mengindeks Galeri
                                        </span>
                                        <span className="text-xs text-[#7e9cc7]">
                                            Matikan opsi ini untuk menyisipkan meta tag{' '}
                                            <code className="text-[#7dd3fc]">noindex</code> agar galeri tidak muncul di
                                            Google.
                                        </span>
                                    </div>
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
                            >
                                <Save className="h-4 w-4" />
                                <span>{processing ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                            </button>
                        </>
                    )}
                </Form>
            </div>
        </AdminLayout>
    );
}

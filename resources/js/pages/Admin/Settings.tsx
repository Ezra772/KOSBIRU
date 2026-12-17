import { Form } from '@inertiajs/react';
import { Save } from 'lucide-react';

import AdminLayout from '../../layouts/AdminLayout';
import type { SiteSettings } from '../../types/kosbiru';

interface Props {
    settings: SiteSettings;
}

export default function AdminSettings({ settings }: Props) {
    return (
        <AdminLayout active="settings" subtitle="Konfigurasi galeri" title="Pengaturan Situs">
            <div className="max-w-2xl rounded-xl border border-[#e5e8f0] bg-white p-6 shadow-[0_2px_12px_rgba(26,31,54,0.04)]">
                <Form action="/kosbiru/admin/settings" method="put" className="space-y-5">
                    {({ errors, processing }) => (
                        <>
                            <div>
                                <label
                                    htmlFor="welcome_title"
                                    className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                >
                                    Judul Beranda
                                </label>
                                <input
                                    id="welcome_title"
                                    name="welcome_title"
                                    type="text"
                                    required
                                    defaultValue={settings.welcome_title}
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-3.5 py-2.5 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                />
                                {errors.welcome_title && (
                                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.welcome_title}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="welcome_text"
                                    className="mb-1.5 block text-xs font-semibold text-[#4a5168]"
                                >
                                    Teks Sambutan Beranda
                                </label>
                                <textarea
                                    id="welcome_text"
                                    name="welcome_text"
                                    rows={3}
                                    required
                                    defaultValue={settings.welcome_text}
                                    className="w-full rounded-lg border border-[#dce0ec] bg-white px-3.5 py-2.5 text-sm text-[#1a1f36] focus:border-[#464e73] focus:outline-none"
                                />
                                {errors.welcome_text && (
                                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.welcome_text}</p>
                                )}
                            </div>

                            <div className="space-y-3 rounded-lg border border-[#e6e9f2] bg-[#fafbfe] p-4">
                                <label className="flex cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        name="allow_download"
                                        defaultChecked={settings.allow_download}
                                        className="mt-0.5 h-4 w-4 rounded border-[#cfd5e6] text-[#464e73] focus:ring-[#464e73]"
                                    />
                                    <div>
                                        <span className="block text-sm font-semibold text-[#1a1f36]">
                                            Izinkan Pengunjung Mengunduh Foto &amp; Video
                                        </span>
                                        <span className="text-xs text-[#7c8399]">
                                            Jika dimatikan, tombol unduh hanya tersedia untuk Admin.
                                        </span>
                                    </div>
                                </label>

                                <label className="flex cursor-pointer items-start gap-3 border-t border-[#e6e9f2] pt-3">
                                    <input
                                        type="checkbox"
                                        name="allow_indexing"
                                        defaultChecked={settings.allow_indexing}
                                        className="mt-0.5 h-4 w-4 rounded border-[#cfd5e6] text-[#464e73] focus:ring-[#464e73]"
                                    />
                                    <div>
                                        <span className="block text-sm font-semibold text-[#1a1f36]">
                                            Izinkan Mesin Pencari Mengindeks Galeri
                                        </span>
                                        <span className="text-xs text-[#7c8399]">
                                            Matikan opsi ini untuk menyisipkan meta tag{' '}
                                            <code className="rounded bg-[#eef0f6] px-1 text-[#464e73]">noindex</code>{' '}
                                            agar galeri tidak muncul di Google.
                                        </span>
                                    </div>
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#464e73] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#353c5c] disabled:opacity-50"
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

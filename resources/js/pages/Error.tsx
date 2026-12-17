import { Link } from '@inertiajs/react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-[#1a1f36]">
            <main className="text-center">
                <p className="font-script text-2xl font-semibold text-[#464e73]">Kos Biru</p>
                <div className="mt-2 flex items-center justify-center gap-4 text-[#6c7388]">
                    <span className="border-r border-[#e4e7f0] pr-4 text-2xl font-extrabold text-[#1a1f36]">
                        {error.status}
                    </span>
                    <p className="text-sm">{error.message}</p>
                </div>
                <div className="mt-6">
                    <Link
                        href="/kosbiru/"
                        className="inline-block rounded-sm bg-[#464e73] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#353c5c]"
                    >
                        Kembali ke Beranda
                    </Link>
                </div>
            </main>
        </div>
    );
}

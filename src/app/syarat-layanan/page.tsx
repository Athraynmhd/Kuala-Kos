import type { Metadata } from "next";
import Link from "next/link";
import SiteLayout from "@/components/layout/SiteLayout";
import PageHeading from "@/components/ui/PageHeading";

export const metadata: Metadata = { title: "Syarat Layanan | Kuala Kos" };

// Draf; wajib ditinjau hukum sebelum rilis (PRD bagian 13).
export default function Page() {
    return <SiteLayout><PageHeading title="Syarat Layanan" /><section className="tf-container tf-spacing-1"><div className="d-grid gap_24" style={{ maxWidth: 850, margin: "0 auto" }}>
        <p><em>Draf, menunggu tinjauan hukum sebelum layanan dibuka untuk umum.</em> Dengan mendaftar, Anda menyetujui syarat berikut dan <Link href="/privacy-policy" className="link">Kebijakan Privasi</Link>.</p>

        <div><h5 className="mb_12">Layanan</h5><p>Kuala Kos adalah direktori kos di sekitar Banda Aceh dan Aceh Besar yang mempertemukan pencari dengan pemilik. Selama tahap ini layanan gratis. Kesepakatan sewa, pembayaran, dan serah terima kamar terjadi langsung antara pencari dan pemilik; Kuala Kos bukan pihak dalam perjanjian sewa.</p></div>

        <div><h5 className="mb_12">Akun</h5><p>Gunakan nama asli dan nomor HP milik Anda sendiri, dan jaga kerahasiaan password. Satu akun bisa dipakai sebagai pencari sekaligus pemilik setelah pengajuan pemilik disetujui. Anda bisa menghapus akun kapan saja dari halaman <Link href="/akun" className="link">Akun Saya</Link>.</p></div>

        <div><h5 className="mb_12">Kewajiban pemilik</h5><p>Pemilik bertanggung jawab atas kebenaran data kos: alamat, titik lokasi, harga, fasilitas, foto asli, dan stok kamar. Stok perlu dikonfirmasi berkala. Setiap iklan dan perubahan penting diperiksa admin sebelum tayang. Pemilik hanya boleh memasang kos yang memang dikelolanya.</p></div>

        <div><h5 className="mb_12">Yang dilarang</h5><ul className="d-grid gap_8" style={{ listStyle: "disc", paddingLeft: 20 }}>
            <li>Memasang iklan palsu, foto yang bukan kos tersebut, atau harga yang menyesatkan.</li>
            <li>Meminta pembayaran sebelum pencari melihat kos, atau bentuk penipuan lain.</li>
            <li>Mengumpulkan nomor HP pengguna lain untuk tujuan di luar sewa kos.</li>
            <li>Mengganggu, menyerang, atau mencoba membobol layanan.</li>
        </ul></div>

        <div><h5 className="mb_12">Moderasi</h5><p>Admin dapat meminta perbaikan, menangguhkan, atau mengarsipkan iklan yang melanggar. Setiap tindakan admin tercatat. Laporkan iklan yang mencurigakan lewat tombol laporkan di halaman kos.</p></div>

        <div><h5 className="mb_12">Tips aman</h5><p>Lihat kamar secara langsung sebelum membayar, minta kuitansi, dan jangan mentransfer uang muka kepada pihak yang belum bisa Anda temui.</p></div>

        <div><h5 className="mb_12">Batas tanggung jawab dan hukum</h5><p>Kami berusaha menjaga data tetap akurat tetapi tidak menjamin setiap informasi dari pemilik. Syarat ini tunduk pada hukum Republik Indonesia. Pertanyaan dapat dikirim melalui halaman <Link href="/contacts" className="link">Kontak</Link>.</p></div>
    </div></section></SiteLayout>;
}

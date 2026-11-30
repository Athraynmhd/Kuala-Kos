import type { Metadata } from "next";
import Link from "next/link";
import SiteLayout from "@/components/layout/SiteLayout";
import PageHeading from "@/components/ui/PageHeading";

export const metadata: Metadata = { title: "Kebijakan Privasi | Kuala Kos" };

// Draf mengacu UU 27/2022 tentang Pelindungan Data Pribadi; wajib ditinjau hukum sebelum rilis (PRD bagian 13).
export default function Page() {
    return <SiteLayout><PageHeading title="Kebijakan Privasi" /><section className="tf-container tf-spacing-1"><div className="d-grid gap_24" style={{ maxWidth: 850, margin: "0 auto" }}>
        <p><em>Draf, menunggu tinjauan hukum sebelum layanan dibuka untuk umum.</em> Kebijakan ini menjelaskan data apa yang diproses Kuala Kos, untuk apa, dan apa hak Anda sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>

        <div><h5 className="mb_12">Data yang kami proses</h5><ul className="d-grid gap_8" style={{ listStyle: "disc", paddingLeft: 20 }}>
            <li><strong>Akun:</strong> nama, nomor HP, dan password. Password disimpan sebagai hash satu arah sehingga tidak bisa dibaca, termasuk oleh kami.</li>
            <li><strong>Aktivitas:</strong> kos yang Anda simpan, catatan kapan Anda menghubungi pemilik kos tertentu, dan laporan yang Anda kirim.</li>
            <li><strong>Pemilik kos:</strong> data kos, alamat lengkap, titik lokasi, harga, stok kamar, dan foto. Metadata foto, termasuk lokasi GPS, dihapus saat diunggah.</li>
            <li><strong>Teknis:</strong> alamat IP dan catatan permintaan untuk keamanan, pembatasan percobaan masuk, dan penanganan gangguan.</li>
            <li><strong>Cookie:</strong> hanya satu cookie sesi (<code>kk_session</code>) agar Anda tetap masuk. Kami tidak memakai cookie iklan atau pelacak.</li>
        </ul></div>

        <div><h5 className="mb_12">Untuk apa</h5><p>Menjalankan akun, menampilkan dan memeriksa iklan kos, menghubungkan pencari dengan pemilik, menangani laporan penipuan, dan menjaga keamanan layanan. Dasar pemrosesannya adalah persetujuan Anda saat mendaftar dan pelaksanaan layanan yang Anda minta. Data tidak dijual dan tidak dipakai untuk iklan.</p></div>

        <div><h5 className="mb_12">Yang terlihat oleh orang lain</h5><p>Halaman kos menampilkan nama kos, kawasan, harga, fasilitas, foto yang sudah diperiksa, dan perkiraan lokasi yang digeser 50–100 meter. Alamat lengkap tidak ditampilkan. Nomor HP pemilik hanya diberikan kepada pencari yang sudah masuk dan menekan tombol hubungi, lalu percakapan berlanjut di WhatsApp.</p></div>

        <div><h5 className="mb_12">Pihak lain yang terlibat</h5><p>Penyedia hosting dan database yang menyimpan data atas nama kami; OpenStreetMap yang menyajikan gambar peta (menerima alamat IP Anda saat peta dimuat); dan WhatsApp bila Anda memilih menghubungi pemilik. Kami tidak membagikan data kepada pihak lain kecuali diwajibkan hukum.</p></div>

        <div><h5 className="mb_12">Berapa lama disimpan</h5><p>Sesi masuk berakhir setelah 30 hari. Catatan pembatasan percobaan dihapus setelah 2 hari. Data akun, kos tersimpan, dan catatan kontak disimpan selama akun aktif. Laporan dan riwayat tindakan admin disimpan untuk keperluan moderasi, tanpa lagi terhubung ke nama dan nomor Anda setelah akun dihapus.</p></div>

        <div><h5 className="mb_12">Hak Anda</h5><ul className="d-grid gap_8" style={{ listStyle: "disc", paddingLeft: 20 }}>
            <li>Melihat dan memperbaiki data akun di halaman <Link href="/akun" className="link">Akun Saya</Link>.</li>
            <li>Menghapus akun kapan saja dari halaman yang sama. Nama dan nomor HP dihapus, sesi dicabut, kos tersimpan dan catatan kontak dibuang, dan kos milik Anda diturunkan dari pencarian.</li>
            <li>Menarik persetujuan, yang dilakukan dengan menghapus akun.</li>
            <li>Mengajukan pertanyaan atau keberatan melalui halaman <Link href="/contacts" className="link">Kontak</Link>.</li>
        </ul></div>

        <div><h5 className="mb_12">Keamanan</h5><p>Koneksi terenkripsi, password dengan hash argon2id, token sesi yang hanya disimpan dalam bentuk hash, pembatasan percobaan masuk, pemeriksaan setiap iklan sebelum tayang, dan riwayat tindakan admin yang tidak bisa diubah. Bila terjadi kebocoran data, kami akan memberi tahu pengguna yang terdampak sesuai ketentuan undang-undang.</p></div>

        <div><h5 className="mb_12">Perubahan</h5><p>Perubahan penting akan diumumkan di halaman ini sebelum berlaku. Lihat juga <Link href="/syarat-layanan" className="link">Syarat Layanan</Link>.</p></div>
    </div></section></SiteLayout>;
}

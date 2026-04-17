<?php

namespace App\Notifications;

use App\Models\DraftStokPersediaan;
use Illuminate\Notifications\Messages\MailMessage;

class StokDiverifikasi extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(
        public DraftStokPersediaan $draft,
        public string $status, // 'disetujui' or 'ditolak'
        public ?string $alasan = null
    ) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $namaBarang = $this->draft->nama_barang ?? '-';
        $jumlahStok = $this->draft->stok_barang ?? 0;
        $satuan = $this->draft->satuan ?? 'unit';
        $isApproved = $this->status === 'disetujui';

        $mail = (new MailMessage)
            ->subject(($isApproved ? 'Stok Disetujui' : 'Stok Ditolak').' - '.$namaBarang)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Penambahan stok barang Anda telah '.($isApproved ? 'disetujui' : 'ditolak').' oleh Verifikator.')
            ->line('Nama Barang: '.$namaBarang)
            ->line('Jumlah Stok: '.$jumlahStok.' '.$satuan);

        if (! $isApproved && $this->alasan) {
            $mail->line('Alasan Penolakan: '.$this->alasan);
        }

        $mail->line('Silakan periksa status stok Anda di sistem.')
            ->action('Lihat Stok Barang', url('/stok-barang'));

        return $mail;
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $namaBarang = $this->draft->nama_barang ?? '-';
        $jumlahStok = $this->draft->stok_barang ?? 0;
        $satuan = $this->draft->satuan ?? 'unit';
        $isApproved = $this->status === 'disetujui';

        return [
            'title' => $isApproved ? 'Stok Disetujui' : 'Stok Ditolak',
            'message' => $isApproved
                ? 'Penambahan stok '.$jumlahStok.' '.$satuan.' untuk barang '.$namaBarang.' telah disetujui.'
                : 'Penambahan stok untuk barang '.$namaBarang.' ditolak. Alasan: '.($this->alasan ?? '-'),
            'url' => '/stok-barang',
            'type' => 'stok_verifikasi',
        ];
    }
}

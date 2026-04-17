<?php

namespace App\Notifications;

use App\Models\DraftStokPersediaan;
use Illuminate\Notifications\Messages\MailMessage;

class BarangDiverifikasi extends DatabaseImmediateMailQueuedNotification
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
        $merk = $this->draft->merk ?? '-';
        $isApproved = $this->status === 'disetujui';

        $mail = (new MailMessage)
            ->subject(($isApproved ? 'Barang Disetujui' : 'Barang Ditolak').' - '.$namaBarang)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Barang yang Anda tambahkan telah '.($isApproved ? 'disetujui' : 'ditolak').' oleh Verifikator.')
            ->line('Nama Barang: '.$namaBarang)
            ->line('Merk: '.$merk);

        if (! $isApproved && $this->alasan) {
            $mail->line('Alasan Penolakan: '.$this->alasan);
        }

        $mail->line('Silakan periksa status barang Anda di sistem.')
            ->action('Lihat Stok Barang', url('/stok-barang'));

        return $mail;
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $namaBarang = $this->draft->nama_barang ?? '-';
        $merk = $this->draft->merk ?? '-';
        $isApproved = $this->status === 'disetujui';
        $url = $isApproved
            ? '/stok-barang'
            : '/stok-barang/ditolak/'.$this->draft->id_barang.'/tindakan';

        return [
            'title' => $isApproved ? 'Barang Disetujui' : 'Barang Ditolak',
            'message' => $isApproved
                ? 'Barang '.$namaBarang.' ('.$merk.') telah disetujui dan ditambahkan ke sistem.'
                : 'Barang '.$namaBarang.' ('.$merk.') ditolak. Alasan: '.($this->alasan ?? '-'),
            'reason' => $this->alasan,
            'url' => $url,
            'type' => 'barang_verifikasi',
        ];
    }
}

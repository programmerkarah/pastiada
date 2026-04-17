<?php

namespace App\Notifications;

use App\Models\PelaksanaanPengadaan;
use Illuminate\Notifications\Messages\MailMessage;

class PelaksanaanSerahTerimaSelesai extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public PelaksanaanPengadaan $pelaksanaan) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $judul = $this->pelaksanaan->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->pelaksanaan->id;
        $encodedId = base64_encode(json_encode(['id' => $this->pelaksanaan->id]));

        return (new MailMessage)
            ->subject('Serah Terima Selesai - Mulai Transfer Barang ke Operator - '.$judul)
            ->greeting('Halo, '.$notifiable->name)
            ->line('PPK telah menyelesaikan proses serah terima untuk pengadaan \''.($judul).'\'. Silakan segera inisiasi transfer barang ke Operator.')
            ->line('Pengadaan: '.$judul)
            ->line('Penyedia: '.($this->pelaksanaan->penyedia_name ?? '-'))
            ->action('Lihat Pelaksanaan Pengadaan', url('/pelaksanaan-pengadaan/'.$encodedId))
            ->line('Buat Transfer Stok ke Operator setelah serah terima dikonfirmasi.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $judul = $this->pelaksanaan->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->pelaksanaan->id;
        $encodedId = base64_encode(json_encode(['id' => $this->pelaksanaan->id]));

        return [
            'title' => 'Serah Terima Selesai',
            'message' => 'Serah terima untuk \''.($judul).'\' telah selesai. Silakan mulai transfer barang ke Operator.',
            'url' => '/pelaksanaan-pengadaan/'.$encodedId,
            'type' => 'pelaksanaan_pengadaan',
        ];
    }
}

<?php

namespace App\Notifications;

use App\Models\PelaksanaanPengadaan;
use Illuminate\Notifications\Messages\MailMessage;

class PelaksanaanMasukSerahTerima extends DatabaseImmediateMailQueuedNotification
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
            ->subject('Proses Serah Terima Pengadaan Dimulai - '.$judul)
            ->greeting('Halo PPK, '.$notifiable->name)
            ->line('Pejabat Pengadaan telah menyelesaikan tahap pemilihan penyedia dan pengadaan memasuki tahap Serah Terima.')
            ->line('Pengadaan: '.$judul)
            ->line('Penyedia: '.($this->pelaksanaan->penyedia_name ?? '-'))
            ->line('Nilai Kontrak: Rp '.number_format((float) $this->pelaksanaan->total_value, 0, ',', '.'))
            ->action('Mulai Proses Serah Terima', url('/pelaksanaan-pengadaan/'.$encodedId))
            ->line('Mohon segera lakukan proses serah terima barang.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $judul = $this->pelaksanaan->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->pelaksanaan->id;
        $encodedId = base64_encode(json_encode(['id' => $this->pelaksanaan->id]));

        return [
            'title' => 'Serah Terima Pengadaan',
            'message' => 'Pengadaan \''.($judul).'\' memasuki tahap serah terima. Mohon lakukan proses serah terima barang.',
            'url' => '/pelaksanaan-pengadaan/'.$encodedId,
            'type' => 'pelaksanaan_pengadaan',
        ];
    }
}

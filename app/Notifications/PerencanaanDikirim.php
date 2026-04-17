<?php

namespace App\Notifications;

use App\Models\PerencanaanPengadaan;
use Illuminate\Notifications\Messages\MailMessage;

class PerencanaanDikirim extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public PerencanaanPengadaan $perencanaan) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Perencanaan Pengadaan Baru Menunggu Persetujuan - '.$this->perencanaan->judul)
            ->greeting('Halo PPK, '.$notifiable->name)
            ->line(($this->perencanaan->creator?->name ?? 'Pejabat Pengadaan').' telah mengirimkan perencanaan pengadaan dan memerlukan persetujuan Anda.')
            ->line('Judul: '.$this->perencanaan->judul)
            ->line('Total Estimasi: Rp '.number_format((float) $this->perencanaan->total_estimated_value, 0, ',', '.'))
            ->action('Tinjau Perencanaan Pengadaan', url('/ppk/perencanaan/'.$this->perencanaan->hash_id))
            ->line('Mohon segera ditindaklanjuti.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Perencanaan Pengadaan Baru',
            'message' => ($this->perencanaan->creator?->name ?? 'Pejabat Pengadaan').' mengajukan perencanaan pengadaan: '.$this->perencanaan->judul.'. Mohon ditindaklanjuti.',
            'url' => '/ppk/perencanaan/'.$this->perencanaan->hash_id,
            'type' => 'perencanaan_pengadaan',
        ];
    }
}

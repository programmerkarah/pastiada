<?php

namespace App\Notifications;

use App\Models\PerencanaanPengadaan;
use Illuminate\Notifications\Messages\MailMessage;

class PerencanaanDitindaklanjuti extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(
        public PerencanaanPengadaan $perencanaan,
        public string $action // 'approved' or 'rejected'
    ) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $isApproved = $this->action === 'approved';
        $targetUrl = '/perencanaan-pengadaan/'.$this->perencanaan->hash_id;

        $mail = (new MailMessage)
            ->subject(($isApproved ? 'Perencanaan Pengadaan Disetujui' : 'Perencanaan Pengadaan Ditolak').' - '.$this->perencanaan->judul)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Perencanaan pengadaan \''.($this->perencanaan->judul).'\' telah '.($isApproved ? 'disetujui' : 'ditolak').' oleh PPK.');

        if ($isApproved) {
            $mail->line('Perencanaan pengadaan ini dapat dilanjutkan ke tahap Pelaksanaan Pengadaan.')
                ->action('Lihat Perencanaan', url($targetUrl));
        } else {
            $mail->line('Catatan PPK: '.($this->perencanaan->catatan_ppk ?? '-'))
                ->line('Silakan perbaiki perencanaan sesuai instruksi/catatan dan ajukan kembali.')
                ->action('Perbaiki Perencanaan', url($targetUrl));
        }

        return $mail;
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $isApproved = $this->action === 'approved';

        return [
            'title' => $isApproved ? 'Perencanaan Pengadaan Disetujui' : 'Perencanaan Pengadaan Ditolak',
            'message' => $isApproved
                ? 'Perencanaan \''.($this->perencanaan->judul).'\' disetujui. Lanjutkan ke Pelaksanaan Pengadaan.'
                : 'Perencanaan \''.($this->perencanaan->judul).'\' ditolak. Catatan: '.($this->perencanaan->catatan_ppk ?? '-').'. Silakan perbaiki.',
            'url' => '/perencanaan-pengadaan/'.$this->perencanaan->hash_id,
            'type' => 'perencanaan_pengadaan',
        ];
    }
}

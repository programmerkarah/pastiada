<?php

namespace App\Notifications;

use App\Models\UsulanPengadaan;
use Illuminate\Notifications\Messages\MailMessage;

class UsulanPengadaanDitindaklanjuti extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public UsulanPengadaan $usulan) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $statusLabel = match ($this->usulan->status) {
            'disetujui' => 'Disetujui',
            'ditolak' => 'Ditolak',
            default => 'Direview sebagian',
        };

        return (new MailMessage)
            ->subject('Usulan Pengadaan Anda Telah Ditindaklanjuti - '.$this->usulan->judul)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Usulan pengadaan Anda \''.($this->usulan->judul ?: '-').'\' telah ditindaklanjuti oleh PPK.')
            ->line('Status: '.$statusLabel)
            ->line('Catatan PPK: '.($this->usulan->catatan_reviewer ?? '-'))
            ->action('Lihat Detail Usulan', url('/usulan-pengadaan/'.$this->usulan->hash_id))
            ->line('Silakan tinjau hasil review dan ambil tindakan yang diperlukan.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $statusLabel = match ($this->usulan->status) {
            'disetujui' => 'disetujui',
            'ditolak' => 'ditolak',
            default => 'direview sebagian',
        };

        return [
            'title' => 'Usulan Pengadaan Ditindaklanjuti',
            'message' => 'Usulan pengadaan \''.($this->usulan->judul).'\' telah '.$statusLabel.' oleh PPK. Catatan: '.($this->usulan->catatan_reviewer ?? '-'),
            'url' => '/usulan-pengadaan/'.$this->usulan->hash_id,
            'type' => 'usulan_pengadaan',
        ];
    }
}

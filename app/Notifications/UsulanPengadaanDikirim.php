<?php

namespace App\Notifications;

use App\Models\UsulanPengadaan;
use Illuminate\Notifications\Messages\MailMessage;

class UsulanPengadaanDikirim extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public UsulanPengadaan $usulan) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Usulan Pengadaan Baru - '.$this->usulan->judul)
            ->greeting('Halo PPK, '.$notifiable->name)
            ->line(($this->usulan->user?->name ?? 'User').' telah mengajukan usulan pengadaan baru yang memerlukan tindak lanjut Anda.')
            ->line('Judul: '.$this->usulan->judul)
            ->line('Keterangan: '.($this->usulan->keterangan ?? '-'))
            ->action('Tinjau Usulan Pengadaan', url('/ppk/usulan/'.$this->usulan->hash_id))
            ->line('Mohon segera ditindaklanjuti.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Usulan Pengadaan Baru',
            'message' => ($this->usulan->user?->name ?? 'User').' mengajukan usulan pengadaan: '.$this->usulan->judul.'. Mohon ditindaklanjuti.',
            'url' => '/ppk/usulan/'.$this->usulan->hash_id,
            'type' => 'usulan_pengadaan',
        ];
    }
}

<?php

namespace App\Notifications;

use App\Models\FormPermintaan;
use Illuminate\Notifications\Messages\MailMessage;

class FormPermintaanDikirim extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public FormPermintaan $permintaan) {}

    protected function getEncodedPermintaanId(): string
    {
        return base64_encode(json_encode(['id' => $this->permintaan->id]));
    }

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $nomor = $this->permintaan->nomor_surat.'/'.$this->permintaan->bulan_nomor_surat.'/'.$this->permintaan->tahun_nomor_surat;
        $encodedId = $this->getEncodedPermintaanId();

        return (new MailMessage)
            ->subject('Form Permintaan Baru - '.$nomor)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Form permintaan baru telah dikirim oleh '.$this->permintaan->user?->name.' dan memerlukan verifikasi Anda.')
            ->line('Nomor Surat: '.$nomor)
            ->line('Tim: '.($this->permintaan->tim ?? '-'))
            ->action('Lihat Form Permintaan', url('/permintaan/'.$encodedId))
            ->line('Silakan lakukan verifikasi secepatnya.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $nomor = $this->permintaan->nomor_surat.'/'.$this->permintaan->bulan_nomor_surat.'/'.$this->permintaan->tahun_nomor_surat;
        $encodedId = $this->getEncodedPermintaanId();

        return [
            'title' => 'Form Permintaan Baru',
            'message' => ($this->permintaan->user?->name ?? 'User').' mengirim form permintaan '.$nomor.' dan menunggu verifikasi.',
            'url' => '/permintaan/'.$encodedId,
            'type' => 'form_permintaan',
        ];
    }
}

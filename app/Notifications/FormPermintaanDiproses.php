<?php

namespace App\Notifications;

use App\Models\FormPermintaan;
use Illuminate\Notifications\Messages\MailMessage;

class FormPermintaanDiproses extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(
        public FormPermintaan $permintaan,
        public string $action // 'approved' or 'rejected'
    ) {}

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
        $isApproved = $this->action === 'approved';
        $encodedId = $this->getEncodedPermintaanId();

        $mail = (new MailMessage)
            ->subject(($isApproved ? 'Form Permintaan Disetujui' : 'Form Permintaan Ditolak').' - '.$nomor)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Form permintaan Anda dengan nomor '.$nomor.' telah '.($isApproved ? 'disetujui' : 'ditolak').'.');

        if ($isApproved) {
            $mail->line('Silakan cetak form permintaan dan lanjutkan proses pengambilan barang.')
                ->action('Cetak Form Permintaan', url('/permintaan/'.$encodedId.'/print'));
        } else {
            $alasan = $this->permintaan->alasan_tolak ?? '-';
            $mail->line('Alasan penolakan: '.$alasan)
                ->line('Silakan buat ulang form permintaan dengan perbaikan yang diperlukan.')
                ->action('Buat Form Permintaan Baru', url('/permintaan/create'));
        }

        return $mail;
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $nomor = $this->permintaan->nomor_surat.'/'.$this->permintaan->bulan_nomor_surat.'/'.$this->permintaan->tahun_nomor_surat;
        $isApproved = $this->action === 'approved';
        $encodedId = $this->getEncodedPermintaanId();

        return [
            'title' => $isApproved ? 'Form Permintaan Disetujui' : 'Form Permintaan Ditolak',
            'message' => $isApproved
                ? 'Form permintaan '.$nomor.' disetujui. Silakan cetak form permintaan.'
                : 'Form permintaan '.$nomor.' ditolak. Alasan: '.($this->permintaan->alasan_tolak ?? '-').'. Silakan buat ulang.',
            'url' => '/permintaan/'.$encodedId,
            'type' => 'form_permintaan',
        ];
    }
}

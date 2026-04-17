<?php

namespace App\Notifications;

use App\Models\DraftStokPersediaan;
use Illuminate\Notifications\Messages\MailMessage;

class BarangMetadataEdit extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(
        public DraftStokPersediaan $draft,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Terdapat Pengajuan Perubahan Metadata Barang')
            ->line("Operator telah mengajukan perubahan metadata barang: {$this->draft->nama_barang}")
            ->line("Merk: {$this->draft->merk}")
            ->line("Kategori: {$this->draft->kategori}")
            ->line("Satuan: {$this->draft->satuan}")
            ->action('Lihat Detail', route('persediaan.index'))
            ->line('Silakan verifikasi perubahan metadata barang tersebut.');
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Perubahan Metadata Barang',
            'message' => "Pengajuan perubahan metadata untuk barang {$this->draft->nama_barang} ({$this->draft->merk})",
            'url' => '/stok-barang',
            'type' => 'barang_metadata_edit',
        ];
    }
}

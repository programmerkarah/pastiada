<?php

namespace App\Notifications;

use App\Models\TransferStok;
use Illuminate\Notifications\Messages\MailMessage;

class TransferStokDitolak extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public TransferStok $transfer) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $judul = $this->transfer->pelaksanaanPengadaan?->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->transfer->pelaksanaan_pengadaan_id;

        return (new MailMessage)
            ->subject('Transfer Stok Ditolak - Perlu Perbaikan - '.$judul)
            ->greeting('Halo Operator, '.$notifiable->name)
            ->line('Transfer stok dari pengadaan \''.($judul).'\' telah ditolak oleh Verifikator dan memerlukan perbaikan.')
            ->line('Catatan Verifikator: '.($this->transfer->catatan_verifikator ?? '-'))
            ->action('Perbaiki Transfer Stok', url('/transfer-stok/'.$this->transfer->id))
            ->line('Silakan perbaiki mapping barang sesuai catatan dan ajukan kembali.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $judul = $this->transfer->pelaksanaanPengadaan?->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->transfer->pelaksanaan_pengadaan_id;

        return [
            'title' => 'Transfer Stok Ditolak',
            'message' => 'Transfer stok dari \''.($judul).'\' ditolak. Catatan: '.($this->transfer->catatan_verifikator ?? '-').'. Silakan perbaiki dan ajukan kembali.',
            'url' => '/transfer-stok/'.$this->transfer->id,
            'type' => 'transfer_stok',
        ];
    }
}

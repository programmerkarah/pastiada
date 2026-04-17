<?php

namespace App\Notifications;

use App\Models\TransferStok;
use Illuminate\Notifications\Messages\MailMessage;

class TransferStokDibuat extends DatabaseImmediateMailQueuedNotification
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
            ->subject('Pengajuan Transfer Stok Baru - '.$judul)
            ->greeting('Halo Operator, '.$notifiable->name)
            ->line(($this->transfer->creator?->name ?? 'Pejabat Pengadaan').' telah membuat usulan transfer stok yang memerlukan proses mapping barang ke stok persediaan.')
            ->line('Pengadaan: '.$judul)
            ->line('Jumlah Item: '.$this->transfer->items->count().' item')
            ->action('Proses Mapping Transfer Stok', url('/transfer-stok/'.$this->transfer->id))
            ->line('Silakan lakukan mapping barang ke stok persediaan yang sesuai.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $judul = $this->transfer->pelaksanaanPengadaan?->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->transfer->pelaksanaan_pengadaan_id;

        return [
            'title' => 'Pengajuan Transfer Stok Baru',
            'message' => 'Pengajuan transfer stok dari \''.($judul).'\' menunggu proses mapping barang ke stok persediaan.',
            'url' => '/transfer-stok/'.$this->transfer->id,
            'type' => 'transfer_stok',
        ];
    }
}

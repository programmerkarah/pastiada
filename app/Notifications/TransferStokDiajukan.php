<?php

namespace App\Notifications;

use App\Models\TransferStok;
use Illuminate\Notifications\Messages\MailMessage;

class TransferStokDiajukan extends DatabaseImmediateMailQueuedNotification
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
            ->subject('Transfer Stok Menunggu Verifikasi - '.$judul)
            ->greeting('Halo Verifikator, '.$notifiable->name)
            ->line(($this->transfer->creator?->name ?? 'Operator').' telah mengirimkan pengajuan transfer stok yang memerlukan verifikasi Anda.')
            ->line('Pengadaan: '.$judul)
            ->line('Jumlah Item: '.$this->transfer->items->count().' item')
            ->action('Verifikasi Transfer Stok', url('/verifikasi-transfer/'.$this->transfer->id))
            ->line('Mohon segera lakukan verifikasi barang.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $judul = $this->transfer->pelaksanaanPengadaan?->perencanaanPengadaan?->judul ?? 'Pengadaan #'.$this->transfer->pelaksanaan_pengadaan_id;

        return [
            'title' => 'Transfer Stok Siap Diverifikasi',
            'message' => 'Transfer stok dari \''.($judul).'\' telah diajukan oleh Operator dan menunggu verifikasi Anda.',
            'url' => '/verifikasi-transfer/'.$this->transfer->id,
            'type' => 'transfer_stok',
        ];
    }
}

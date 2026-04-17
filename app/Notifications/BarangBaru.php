<?php

namespace App\Notifications;

use App\Models\DraftStokPersediaan;
use App\Models\Persediaan;
use Illuminate\Notifications\Messages\MailMessage;

class BarangBaru extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public Persediaan|DraftStokPersediaan $barang, public string $operatorName) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Barang Baru Memerlukan Verifikasi - '.$this->barang->nama_barang)
            ->greeting('Halo Verifikator, '.$notifiable->name)
            ->line('Operator '.$this->operatorName.' telah menambahkan barang baru yang memerlukan verifikasi Anda.')
            ->line('Nama Barang: '.$this->barang->nama_barang)
            ->line('Merk: '.($this->barang->merk ?? '-'))
            ->line('Satuan: '.($this->barang->satuan ?? '-'))
            ->action('Lihat Detail Barang', url('/persediaan/verifikasi-tambah'))
            ->line('Silakan lakukan verifikasi secepatnya.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Barang Baru Memerlukan Verifikasi',
            'message' => $this->operatorName.' menambahkan barang baru: '.$this->barang->nama_barang.' ('.$this->barang->merk.') dan menunggu verifikasi Anda.',
            'url' => '/persediaan/verifikasi-tambah',
            'type' => 'barang_baru',
        ];
    }
}

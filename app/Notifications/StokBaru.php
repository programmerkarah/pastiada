<?php

namespace App\Notifications;

use App\Models\DraftStokPersediaan;
use Illuminate\Notifications\Messages\MailMessage;

class StokBaru extends DatabaseImmediateMailQueuedNotification
{
    public function __construct(public DraftStokPersediaan $draft, public string $operatorName) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Stok Barang Baru Memerlukan Verifikasi - '.$this->draft->nama_barang)
            ->greeting('Halo, '.$notifiable->name)
            ->line('Operator '.$this->operatorName.' telah menambahkan stok barang baru yang memerlukan verifikasi Anda.')
            ->line('Nama Barang: '.$this->draft->nama_barang)
            ->line('Jumlah Stok: '.$this->draft->stok_barang.' '.$this->draft->satuan)
            ->line('Merk: '.($this->draft->merk ?? '-'))
            ->action('Lihat Detail Stok', url('/stok-barang'))
            ->line('Silakan lakukan verifikasi secepatnya.');
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Stok Barang Baru Memerlukan Verifikasi',
            'message' => $this->operatorName.' menambahkan stok '.$this->draft->stok_barang.' unit '.$this->draft->satuan." untuk barang '".$this->draft->nama_barang."' dan menunggu verifikasi Anda.",
            'url' => '/stok-barang',
            'type' => 'stok_baru',
        ];
    }
}

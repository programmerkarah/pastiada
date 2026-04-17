<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

abstract class DatabaseImmediateMailQueuedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function viaConnections(): array
    {
        $defaultQueueConnection = (string) config('queue.default', 'sync');
        $mailQueueConnection = (string) config(
            'queue.notifications_mail_connection',
            $defaultQueueConnection === 'database' ? 'deferred' : $defaultQueueConnection
        );

        return [
            'database' => 'sync',
            'mail' => $mailQueueConnection,
        ];
    }
}

<?php

namespace App\Console\Commands;

use App\Models\Persediaan;
use Illuminate\Console\Command;

class FixStokTersedia extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'fix:stok-tersedia {--dry-run : Show what would be changed without making changes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fix stok_tersedia calculation for all items (stok_tersedia = stok_barang - stok_booking)';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $isDryRun = $this->option('dry-run');

        if ($isDryRun) {
            $this->info('🔍 Running in DRY RUN mode - no changes will be made');
            $this->newLine();
        }

        // Find all items where stok_tersedia != stok_barang - stok_booking
        $items = Persediaan::whereRaw('stok_tersedia != (stok_barang - stok_booking)')->get();

        if ($items->isEmpty()) {
            $this->info('✅ No items need fixing. All stok_tersedia values are correct!');

            return self::SUCCESS;
        }

        $this->info("Found {$items->count()} items with incorrect stok_tersedia");
        $this->newLine();

        $headers = ['ID', 'Nama Barang', 'Stok Barang', 'Stok Booking', 'Stok Tersedia (Old)', 'Stok Tersedia (New)', 'Diff'];
        $rows = [];

        foreach ($items as $item) {
            $oldStokTersedia = $item->stok_tersedia;
            $newStokTersedia = $item->stok_barang - $item->stok_booking;
            $diff = $newStokTersedia - $oldStokTersedia;

            $rows[] = [
                $item->id_barang,
                substr($item->nama_barang, 0, 30),
                $item->stok_barang,
                $item->stok_booking,
                $oldStokTersedia,
                $newStokTersedia,
                ($diff > 0 ? '+' : '').$diff,
            ];

            if (! $isDryRun) {
                $item->stok_tersedia = $newStokTersedia;
                $item->save();
            }
        }

        $this->table($headers, $rows);

        if ($isDryRun) {
            $this->newLine();
            $this->warn('⚠️  DRY RUN: No changes were made. Run without --dry-run to apply changes.');
        } else {
            $this->newLine();
            $this->info("✅ Successfully fixed {$items->count()} items!");
        }

        return self::SUCCESS;
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateSystemSettingsRequest;
use App\Models\ActivityLog;
use App\Models\FormPermintaan;
use App\Models\Persediaan;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class AdminController extends Controller
{
    public function index()
    {
        $isMaintenanceMode = app()->isDownForMaintenance();
        $lastBackup = $this->getLastBackupInfo();
        $totalUsers = \App\Models\User::count();

        return \Inertia\Inertia::render('admin/index', [
            'systemStatus' => [
                'maintenance' => $isMaintenanceMode,
                'status' => $isMaintenanceMode ? 'maintenance' : 'active',
                'label' => $isMaintenanceMode ? 'Maintenance' : 'Active',
            ],
            'lastBackup' => $lastBackup,
            'totalUsers' => $totalUsers,
        ]);
    }

    public function assignRoles(Request $request)
    {
        try {
            // Validasi input
            $request->validate([
                'assignments' => 'required|string',
                'mode' => 'sometimes|in:batch,sync', // batch = add only, sync = replace all
            ]);

            // Dekripsi assignments dari base64
            $assignments = json_decode(base64_decode($request->assignments), true);

            // Validasi hasil decode
            if (! is_array($assignments) || empty($assignments)) {
                ActivityLog::log(
                    'Assign Role Failed',
                    'user',
                    'Gagal assign role: Data assignments tidak valid atau kosong',
                    'error'
                );

                return back()->with('error', 'Data assignments tidak valid atau kosong.');
            }

            $mode = $request->input('mode', 'batch'); // Default ke batch mode
            $successCount = 0;
            $skippedCount = 0;
            $removedCount = 0;

            // Proses setiap assignment
            foreach ($assignments as $assignment) {
                $user = User::findOrFail($assignment['user_id']);
                $targetRoles = $assignment['roles'];

                if ($mode === 'sync') {
                    // Sync mode: Replace all roles dengan yang di-checkbox
                    $currentRoleIds = $user->roles()->pluck('role_id')->toArray();

                    // Hitung perubahan untuk logging
                    $addedRoleIds = array_diff($targetRoles, $currentRoleIds);
                    $removedRoleIds = array_diff($currentRoleIds, $targetRoles);

                    // Sync roles (akan menghapus yang tidak ada di list, dan menambahkan yang baru)
                    $user->roles()->sync($targetRoles);

                    $addedCount = count($addedRoleIds);
                    $removedThisUser = count($removedRoleIds);
                    $successCount += $addedCount;
                    $removedCount += $removedThisUser;

                    // Log activity jika ada perubahan
                    if ($addedCount > 0 || $removedThisUser > 0) {
                        $changeDetails = [];
                        if ($addedCount > 0) {
                            $changeDetails[] = "ditambahkan {$addedCount} role";
                        }
                        if ($removedThisUser > 0) {
                            $changeDetails[] = "dihapus {$removedThisUser} role";
                        }

                        ActivityLog::log(
                            'Update Role',
                            'user',
                            "Mengupdate role user {$user->username}: ".implode(', ', $changeDetails),
                            'success'
                        );
                    }
                } else {
                    // Batch mode: Hanya tambahkan role baru (tidak hapus yang sudah ada)
                    $addedRoles = [];

                    foreach ($targetRoles as $roleId) {
                        // Cek apakah user sudah memiliki role ini
                        if (! $user->roles()->where('role_id', $roleId)->exists()) {
                            // Jika belum ada, tambahkan role
                            $user->roles()->attach($roleId);

                            // Get role name for logging
                            if ($roleId == '1') {
                                $addedRoles[] = 'User';
                            } elseif ($roleId == '2') {
                                $addedRoles[] = 'Operator';
                            } elseif ($roleId == '3') {
                                $addedRoles[] = 'Verifikator';
                            } else {
                                $addedRoles[] = 'Admin';
                            }
                            $successCount++;
                        } else {
                            $skippedCount++;
                        }
                    }

                    // Log activity hanya jika ada role yang ditambahkan
                    if (! empty($addedRoles)) {
                        ActivityLog::log(
                            'Assign Role',
                            'user',
                            'Menambahkan role '.implode(', ', $addedRoles)." ke user {$user->username}",
                            'success'
                        );
                    }
                }
            }

            // Build success message
            if ($mode === 'sync') {
                $message = 'Role berhasil diupdate';
                if ($successCount > 0) {
                    $message .= ": {$successCount} role ditambahkan";
                }
                if ($removedCount > 0) {
                    $message .= $successCount > 0 ? ", {$removedCount} role dihapus" : ": {$removedCount} role dihapus";
                }
            } else {
                $message = "Berhasil menambahkan {$successCount} role";
                if ($skippedCount > 0) {
                    $message .= ", {$skippedCount} role dilewati (sudah ada)";
                }
            }

            return back()->with('success', $message);
        } catch (\Illuminate\Validation\ValidationException $e) {
            ActivityLog::log(
                'Assign Role Failed',
                'user',
                'Gagal assign role: Validasi gagal - '.json_encode($e->errors()),
                'error'
            );
            throw $e;
        } catch (\Exception $e) {
            ActivityLog::log(
                'Assign Role Failed',
                'user',
                'Gagal assign role: '.$e->getMessage(),
                'error',
                ['exception' => get_class($e)]
            );

            return back()->with('error', 'Terjadi kesalahan saat assign role: '.$e->getMessage());
        }
    }

    // Bulk import barang
    public function bulkImport(Request $request)
    {
        $encrypted = $request->input('data');
        if (! $encrypted) {
            return response()->json(['result' => 'Data tidak ditemukan!'], 400);
        }
        $decoded = json_decode(base64_decode($encrypted), true);
        $items = $decoded['items'] ?? [];
        $success = 0;
        $failed = 0;
        $errors = [];
        DB::beginTransaction();
        try {
            foreach ($items as $item) {
                // Validasi minimal nama_barang dan stok_tersedia
                $validator = Validator::make($item, [
                    'nama_barang' => 'required|string',
                    'merk' => 'nullable|string',
                    'kategori' => 'nullable|string',
                    'satuan' => 'nullable|string',
                    'stok_tersedia' => 'required|numeric|min:0',
                ]);
                if ($validator->fails()) {
                    $failed++;
                    $errors[] = $item['nama_barang'] ?? 'Barang tanpa nama';

                    continue;
                }
                // Update jika sudah ada, insert jika belum
                $barang = Persediaan::where('nama_barang', $item['nama_barang'])
                    ->where('merk', $item['merk'] ?? null)
                    ->first();
                if ($barang) {
                    $barang->update([
                        'stok_tersedia' => $item['stok_tersedia'],
                        'satuan' => $item['satuan'] ?? $barang->satuan,
                    ]);
                } else {
                    Persediaan::create([
                        'nama_barang' => $item['nama_barang'],
                        'merk' => $item['merk'] ?? '',
                        'kategori' => $item['kategori'] ?? '',
                        'satuan' => $item['satuan'] ?? '',
                        'stok_barang' => $item['stok_tersedia'],
                        'stok_tersedia' => $item['stok_tersedia'],
                        'flag_active' => 1,
                        'flag_revisi' => 0,
                        'created_by' => $request->user()->id ?? 1,
                    ]);
                }
                $success++;
            }

            // Log activity
            $successDesc = $success === 1 ? 'Menambahkan 1 barang' : "Menambahkan {$success} barang";
            if ($failed > 0) {
                $successDesc .= " ({$failed} gagal disimpan)";
            }

            ActivityLog::log(
                action: 'Import Barang Baru',
                type: 'persediaan',
                description: $successDesc.' melalui import Excel',
                status: $failed > 0 ? 'warning' : 'success',
                metadata: [
                    'total_success' => $success,
                    'total_failed' => $failed,
                    'failed_items' => $errors,
                    'total_processed' => $success + $failed,
                ]
            );

            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();

            // Log error
            ActivityLog::log(
                action: 'Kesalahan Import Barang',
                type: 'persediaan',
                description: 'Gagal melakukan import barang: '.$e->getMessage(),
                status: 'error',
                metadata: [
                    'error_message' => $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ]
            );

            return response()->json(['result' => 'Import gagal: '.$e->getMessage()], 500);
        }
        $msg = "Import selesai. Berhasil: $success, Gagal: $failed";
        if ($failed > 0) {
            $msg .= '. Barang gagal: '.implode(', ', $errors);
        }

        return back()->with('result', $msg);
    }

    // Download template bulk import barang
    public function downloadTemplate()
    {
        // Create spreadsheet
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Template Import Barang');

        // Set headers
        $headers = ['Nama Barang', 'Merk', 'Kategori', 'Satuan', 'Stok Tersedia'];
        $sheet->fromArray($headers, null, 'A1');

        // Style header
        $sheet->getStyle('A1:E1')->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '10B981'], // Emerald-600
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                ],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        // Add example data in row 2
        $exampleData = [
            'Pensil 2B',
            'Faber Castell',
            'Alat Tulis',
            'buah',
            100,
        ];
        $sheet->fromArray($exampleData, null, 'A2');

        // Add another example in row 3
        $exampleData2 = [
            'Kertas A4',
            'Sidu',
            'Alat Tulis',
            'rim',
            50,
        ];
        $sheet->fromArray($exampleData2, null, 'A3');

        // Style example rows with light background
        $sheet->getStyle('A2:E3')->applyFromArray([
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => 'F3F4F6'], // Gray-100
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => 'D1D5DB'],
                ],
            ],
        ]);

        // Auto-size columns
        foreach (range('A', 'E') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        // Add note below the table
        $sheet->setCellValue('A5', 'Catatan:');
        $sheet->setCellValue('A6', '- Baris 2-3 adalah contoh data, bisa dihapus saat mengisi data sebenarnya');
        $sheet->setCellValue('A7', '- Kategori: ATK, ARK, Komputer Supplies, Lainnya');
        $sheet->setCellValue('A8', '- Satuan: buah, pak, kotak, rim, lusin');
        $sheet->setCellValue('A9', '- Stok Tersedia: harus berupa angka');

        $sheet->getStyle('A5')->getFont()->setBold(true);
        $sheet->getStyle('A6:A9')->getFont()->setSize(9);
        $sheet->getStyle('A6:A9')->getFont()->getColor()->setRGB('6B7280'); // Gray-500

        // Generate filename
        $fileName = 'template_bulk_import_barang.xlsx';

        // Create writer and save to temp file
        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'template_').'.xlsx';
        $writer->save($tempFile);

        // Return binary file response
        return response()->file($tempFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="'.$fileName.'"',
        ])->deleteFileAfterSend(true);
    }

    public function saveSettings(UpdateSystemSettingsRequest $request)
    {
        try {
            $validated = $request->validated();
            $defaultMaintenanceMessage = $this->defaultMaintenanceMessage();
            $maintenanceMessage = trim((string) ($validated['maintenance_message'] ?? ''));
            $logDetails = [];
            $needConfigClear = false;

            $envPath = base_path('.env');

            if (file_exists($envPath)) {
                $envContent = file_get_contents($envPath);
                $oldAppName = config('app.name');
                $oldAppDescription = config('app.description');

                // Update APP_NAME
                if (isset($validated['app_name']) && $validated['app_name'] !== $oldAppName) {
                    $envContent = $this->updateEnvValue('APP_NAME', $validated['app_name'], $envContent);
                    $logDetails[] = "Mengubah nama aplikasi dari '{$oldAppName}' menjadi '{$validated['app_name']}'";
                    $needConfigClear = true;
                }

                if (isset($validated['app_description']) && $validated['app_description'] !== $oldAppDescription) {
                    $envContent = $this->updateEnvValue('APP_DESCRIPTION', $validated['app_description'], $envContent);
                    $logDetails[] = 'Mengubah deskripsi aplikasi';
                    $needConfigClear = true;
                }

                // Selalu update maintenance message jika ada perubahan
                $oldMessage = config('app.maintenance_message') ?? $defaultMaintenanceMessage;
                if ($maintenanceMessage !== '' && $maintenanceMessage !== $oldMessage) {
                    $envContent = $this->updateEnvValue('APP_MAINTENANCE_MESSAGE', $maintenanceMessage, $envContent);
                    $logDetails[] = 'Mengubah informasi halaman maintenance';
                    $needConfigClear = true;
                } elseif ($maintenanceMessage === '') {
                    $envContent = $this->updateEnvValue('APP_MAINTENANCE_MESSAGE', $defaultMaintenanceMessage, $envContent);
                    $maintenanceMessage = $defaultMaintenanceMessage;
                    $needConfigClear = true;
                }

                // Simpan perubahan ke .env hanya jika ada perubahan
                if ($needConfigClear) {
                    file_put_contents($envPath, $envContent);
                }
            }

            // Handle maintenance mode
            $wasInMaintenance = app()->isDownForMaintenance();
            if (isset($validated['maintenance_mode'])) {
                if ($validated['maintenance_mode']) {
                    // Simpan message ke storage (untuk dibaca oleh 503.blade.php)
                    Storage::put('framework/maintenance-message.txt', $maintenanceMessage);

                    if (! $wasInMaintenance) {
                        // Clear config sebelum aktifkan maintenance
                        if ($needConfigClear) {
                            Artisan::call('config:clear');
                            $needConfigClear = false;
                        }

                        // Aktifkan maintenance mode dengan secret bypass
                        Artisan::call('down', [
                            '--refresh' => 15,
                            '--secret' => config('app.maintenance_bypass_secret'),
                        ]);
                        $this->removeMaintenancePrerenderTemplate();
                        $logDetails[] = 'Mengaktifkan mode maintenance';
                    } else {
                        // Jika sudah maintenance dan ada perubahan message, re-render
                        if (in_array('Mengubah informasi halaman maintenance', $logDetails)) {
                            Artisan::call('down', [
                                '--refresh' => 15,
                                '--secret' => config('app.maintenance_bypass_secret'),
                            ]);
                            $this->removeMaintenancePrerenderTemplate();
                        }
                    }
                } else {
                    if ($wasInMaintenance) {
                        Artisan::call('up');
                        Storage::delete('framework/maintenance-message.txt');
                        $logDetails[] = 'Menonaktifkan mode maintenance';
                    }
                }
            }

            // Clear config cache hanya sekali di akhir jika diperlukan
            if ($needConfigClear) {
                Artisan::call('config:clear');
            }

            // Build detailed log description
            $logDescription = empty($logDetails)
                ? 'Mengupdate pengaturan sistem'
                : implode(', ', $logDetails);

            // Log activity
            ActivityLog::log(
                'Update Settings',
                'system',
                $logDescription,
                'success',
                ['changes' => $logDetails]
            );

            return back()->with('success', 'Pengaturan berhasil disimpan');
        } catch (\Exception $e) {
            ActivityLog::log(
                'Update Settings Failed',
                'system',
                'Gagal update settings: '.$e->getMessage(),
                'error'
            );

            return back()->with('error', 'Gagal menyimpan pengaturan: '.$e->getMessage());
        }
    }

    private function updateEnvValue(string $key, string $value, string $envContent): string
    {
        $sanitized = str_replace(["\r", "\n"], '', $value);
        $formatted = $key.'="'.str_replace('"', '\\"', $sanitized).'"';

        if (preg_match('/^'.preg_quote($key, '/').'=.*$/m', $envContent) === 1) {
            return preg_replace('/^'.preg_quote($key, '/').'=.*$/m', $formatted, $envContent);
        }

        return rtrim($envContent).PHP_EOL.$formatted.PHP_EOL;
    }

    private function defaultMaintenanceMessage(): string
    {
        return 'Sistem akan kembali aktif dalam waktu dekat. Terima kasih atas pengertian dan kesabaran Anda.';
    }

    private function removeMaintenancePrerenderTemplate(): void
    {
        $downPath = storage_path('framework/down');

        if (! file_exists($downPath)) {
            return;
        }

        $data = json_decode(file_get_contents($downPath), true);

        if (! is_array($data) || ! array_key_exists('template', $data)) {
            return;
        }

        unset($data['template']);

        file_put_contents($downPath, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    }

    public function backupDatabase(Request $request)
    {
        try {
            $backupDir = storage_path('app/public/backups');
            if (! file_exists($backupDir)) {
                mkdir($backupDir, 0755, true);
            }

            $filename = 'backup_'.date('Y-m-d_H-i-s').'.sql';
            $filepath = $backupDir.'/'.$filename;

            $database = config('database.connections.mysql.database');

            // Tables to skip
            $skipTables = ['users', 'sessions'];

            // Always use PHP fallback for now (more reliable across platforms)
            $tables = DB::select('SHOW TABLES');
            $sql = "-- Database Backup\n";
            $sql .= '-- Generated at '.date('Y-m-d H:i:s')."\n";
            $sql .= "-- Database: {$database}\n\n";

            foreach ($tables as $table) {
                // Get table name from stdClass object
                $tableKey = 'Tables_in_'.$database;
                $tableName = $table->{$tableKey};

                // Skip tables
                if (in_array($tableName, $skipTables)) {
                    continue;
                }

                $sql .= "DROP TABLE IF EXISTS `{$tableName}`;\n";

                // Get CREATE TABLE statement
                $createTable = DB::select("SHOW CREATE TABLE `{$tableName}`");
                if ($createTable) {
                    $sql .= $createTable[0]->{'Create Table'}.";\n";
                }

                // Get table data
                $rows = DB::table($tableName)->get();
                if ($rows->count() > 0) {
                    $columns = array_keys((array) $rows[0]);
                    $sql .= "INSERT INTO `{$tableName}` (".implode(',', array_map(fn ($c) => "`{$c}`", $columns)).") VALUES\n";

                    $insertValues = [];
                    foreach ($rows as $row) {
                        $values = [];
                        foreach ($columns as $col) {
                            $value = $row->{$col};
                            $values[] = is_null($value) ? 'NULL' : DB::connection()->getPdo()->quote($value);
                        }
                        $insertValues[] = '('.implode(',', $values).')';
                    }
                    $sql .= implode(",\n", $insertValues).";\n";
                }
                $sql .= "\n";
            }

            if (! empty($sql)) {
                file_put_contents($filepath, $sql);
                $fileSize = filesize($filepath);

                // Log activity
                ActivityLog::log(
                    'Backup Database',
                    'system',
                    "Membuat backup database: {$filename} ({$this->formatBytes($fileSize)})",
                    'success',
                    ['filename' => $filename, 'size' => $fileSize]
                );

                return response()->json([
                    'success' => true,
                    'message' => 'Database backup berhasil dibuat: '.$filename,
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Gagal membuat backup: tidak ada tabel untuk di-backup',
            ], 400);
        } catch (\Exception $e) {
            // Log error
            ActivityLog::log(
                'Backup Database Failed',
                'system',
                'Backup database gagal: '.$e->getMessage(),
                'error'
            );

            return response()->json([
                'success' => false,
                'message' => 'Error: '.$e->getMessage(),
            ], 500);
        }
    }

    public function listBackups()
    {
        try {
            $backupDir = storage_path('app/public/backups');
            $files = glob($backupDir.'/backup_*.sql');

            if (empty($files)) {
                return response()->json([
                    'success' => true,
                    'backups' => [],
                ]);
            }

            $backups = [];
            foreach ($files as $file) {
                $backups[] = [
                    'filename' => basename($file),
                    'size' => filesize($file),
                    'size_formatted' => $this->formatBytes(filesize($file)),
                    'created_at' => date('Y-m-d H:i:s', filemtime($file)),
                    'path' => $file,
                ];
            }

            // Sort by created date descending
            usort($backups, function ($a, $b) {
                return strtotime($b['created_at']) - strtotime($a['created_at']);
            });

            return response()->json([
                'success' => true,
                'backups' => $backups,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error: '.$e->getMessage(),
            ], 500);
        }
    }

    private function formatBytes($bytes, $precision = 2)
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];

        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);

        $bytes /= pow(1024, $pow);

        return round($bytes, $precision).' '.$units[$pow];
    }

    private function getLastBackupInfo()
    {
        try {
            $backupDir = storage_path('app/public/backups');
            $files = glob($backupDir.'/backup_*.sql');

            if (empty($files)) {
                return null;
            }

            // Get the most recent backup file
            usort($files, function ($a, $b) {
                return filemtime($b) - filemtime($a);
            });

            $lastFile = $files[0];
            $createdAt = filemtime($lastFile);

            return [
                'filename' => basename($lastFile),
                'size' => filesize($lastFile),
                'size_formatted' => $this->formatBytes(filesize($lastFile)),
                'created_at' => date('Y-m-d H:i:s', $createdAt),
                'created_at_formatted' => \Carbon\Carbon::createFromTimestamp($createdAt)->diffForHumans(),
            ];
        } catch (\Exception $e) {
            return null;
        }
    }

    public function database()
    {
        $lastBackup = $this->getLastBackupInfo();

        return \Inertia\Inertia::render('admin/database', [
            'dbConnection' => config('database.default'),
            'dbName' => config('database.connections.'.config('database.default').'.database'),
            'dbHost' => config('database.connections.'.config('database.default').'.host'),
            'dbUsername' => config('database.connections.'.config('database.default').'.username'),
            'lastBackup' => $lastBackup,
        ]);
    }

    public function restoreDatabase(Request $request)
    {
        try {
            $backupDir = storage_path('app/public/backups');
            $filename = $request->input('filename');

            if ($filename) {
                // Restore from specific file
                $backupFile = $backupDir.'/'.$filename;
                if (! file_exists($backupFile)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'File backup tidak ditemukan: '.$filename,
                    ], 404);
                }
            } else {
                // Restore from latest backup
                $files = glob($backupDir.'/backup_*.sql');
                if (empty($files)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'File backup tidak ditemukan',
                    ], 404);
                }

                usort($files, function ($a, $b) {
                    return filemtime($b) - filemtime($a);
                });

                $backupFile = $files[0];
            }

            $sql = file_get_contents($backupFile);

            // Disable foreign key checks untuk menghindari constraint error
            DB::statement('SET FOREIGN_KEY_CHECKS=0');

            // Split SQL into individual statements
            $lines = explode("\n", $sql);
            $statement = '';

            foreach ($lines as $line) {
                $line = trim($line);

                // Skip empty lines and comments
                if (empty($line) || str_starts_with($line, '--')) {
                    continue;
                }

                $statement .= ' '.$line;

                // If line ends with semicolon, execute statement
                if (str_ends_with($line, ';')) {
                    $trimmedStatement = trim($statement);
                    if (! empty($trimmedStatement)) {
                        try {
                            DB::statement($trimmedStatement);
                        } catch (\Exception $e) {
                            // Log error but continue
                            Log::warning('Restore statement failed: '.$e->getMessage());
                        }
                    }
                    $statement = '';
                }
            }

            // Re-enable foreign key checks
            DB::statement('SET FOREIGN_KEY_CHECKS=1');

            // Log activity
            ActivityLog::log(
                'Restore Database',
                'system',
                'Database berhasil di-restore dari: '.basename($backupFile),
                'success',
                ['file' => basename($backupFile)]
            );

            return response()->json([
                'success' => true,
                'message' => 'Database berhasil di-restore dari: '.basename($backupFile),
            ]);
        } catch (\Exception $e) {
            // Pastikan foreign key checks di-enable kembali meskipun error
            try {
                DB::statement('SET FOREIGN_KEY_CHECKS=1');
            } catch (\Exception $ex) {
                // Ignore
            }

            // Log error
            ActivityLog::log(
                'Restore Database Failed',
                'system',
                'Restore database gagal: '.$e->getMessage(),
                'error'
            );

            return response()->json([
                'success' => false,
                'message' => 'Error: '.$e->getMessage(),
            ], 500);
        }
    }

    public function downloadBackup(): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $backupDir = storage_path('app/public/backups');
        $files = glob($backupDir.'/backup_*.sql');

        if (empty($files)) {
            abort(404, 'Backup file not found');
        }

        usort($files, function ($a, $b) {
            return filemtime($b) - filemtime($a);
        });

        return response()->download($files[0]);
    }

    public function analytics(): \Inertia\Response
    {
        // Total Permintaan
        $totalPermintaan = FormPermintaan::count();

        // Total Barang
        $totalBarang = Persediaan::count();

        // Total User
        $totalUser = User::count();

        // Approval Rate (Approved / Total * 100)
        $approvedPermintaan = FormPermintaan::where('status', 'Approved')->count();
        $approvalRate = $totalPermintaan > 0 ? round(($approvedPermintaan / $totalPermintaan) * 100) : 0;

        // Permintaan 6 bulan terakhir
        $permintaanData = [];
        for ($i = 5; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $month = $date->format('M');
            $total = FormPermintaan::whereYear('created_at', $date->year)
                ->whereMonth('created_at', $date->month)
                ->count();
            $approved = FormPermintaan::whereYear('created_at', $date->year)
                ->whereMonth('created_at', $date->month)
                ->where('status', 'Approved')
                ->count();
            $rejected = FormPermintaan::whereYear('created_at', $date->year)
                ->whereMonth('created_at', $date->month)
                ->where('status', 'Ditolak')
                ->count();

            $permintaanData[] = [
                'bulan' => $month,
                'total' => $total,
                'approved' => $approved,
                'rejected' => $rejected,
            ];
        }

        // User Role Distribution
        $userRoleData = [
            ['name' => 'User', 'value' => DB::table('role_user')->where('role_id', 1)->count()],
            ['name' => 'Operator', 'value' => DB::table('role_user')->where('role_id', 2)->count()],
            ['name' => 'Verifikator', 'value' => DB::table('role_user')->where('role_id', 3)->count()],
            ['name' => 'Admin', 'value' => DB::table('role_user')->where('role_id', 4)->count()],
        ];

        // Barang berdasarkan kategori
        $barangKategoriData = Persediaan::select('kategori', DB::raw('count(*) as jumlah'))
            ->groupBy('kategori')
            ->orderByDesc('jumlah')
            ->get()
            ->toArray();

        // Activity per hari minggu ini (Last 7 days)
        $activityData = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i);
            $dayName = $date->format('D');

            $permintaan = FormPermintaan::whereDate('created_at', $date->format('Y-m-d'))->count();
            $barang = Persediaan::whereDate('created_at', $date->format('Y-m-d'))->count();
            $user = User::whereDate('created_at', $date->format('Y-m-d'))->count();

            $activityData[] = [
                'hari' => $dayName,
                'permintaan' => $permintaan,
                'barang' => $barang,
                'user' => $user,
            ];
        }

        return \Inertia\Inertia::render('admin/analytics', [
            'totalPermintaan' => $totalPermintaan,
            'totalBarang' => $totalBarang,
            'totalUser' => $totalUser,
            'approvalRate' => $approvalRate,
            'permintaanData' => $permintaanData,
            'userRoleData' => $userRoleData,
            'barangKategoriData' => $barangKategoriData,
            'activityData' => $activityData,
        ]);
    }

    public function logs(Request $request)
    {
        $query = ActivityLog::with('user:id,name')
            ->orderBy('created_at', 'desc');

        // Filter by type
        if ($request->has('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }

        // Search
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('user_name', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Calculate statistics before pagination
        $allLogs = clone $query;
        $allLogsData = $allLogs->get();
        $successCount = $allLogsData->where('status', 'success')->count();
        $warningCount = $allLogsData->where('status', 'warning')->count();
        $errorCount = $allLogsData->where('status', 'error')->count();

        $logs = $query->paginate(10)->through(fn ($log) => [
            'id' => $log->id,
            'timestamp' => $log->created_at->format('Y-m-d H:i:s'),
            'user' => $log->user_name,
            'action' => $log->action,
            'type' => $log->type,
            'description' => $log->description,
            'status' => $log->status,
            'ip_address' => $log->ip_address,
        ]);

        return \Inertia\Inertia::render('admin/logs', [
            'logs' => $logs,
            'statistics' => [
                'success' => $successCount,
                'warning' => $warningCount,
                'error' => $errorCount,
            ],
            'filters' => [
                'type' => $request->type ?? 'all',
                'search' => $request->search ?? '',
            ],
        ]);
    }

    /**
     * Download template kodefikasi barang dengan dropdown validasi
     */
    public function downloadKodefikasiTemplate()
    {
        // Fetch all active barang
        $barangList = Persediaan::select('id_barang', 'nama_barang', 'merk', 'kodefikasi_barang', 'kode_barang')
            ->where('flag_active', 1)
            ->orderBy('nama_barang')
            ->get();

        // Fetch master data
        $masterBid = DB::table('persediaan_bid')->select('kdbid', 'nmbid')->orderBy('kdbid')->get();
        $masterKel = DB::table('persediaan_kel')->select('kdbid', 'kdkel', 'nmkel')->orderBy('kdbid')->orderBy('kdkel')->get();
        $masterSubKel = DB::table('persediaan_subkel')->select('kdbid', 'kdkel', 'kdsubkel', 'nmsubkel')->orderBy('kdbid')->orderBy('kdkel')->orderBy('kdsubkel')->get();
        $masterSubSubKel = DB::table('persediaan_subsubkel')->select('kdbid', 'kdkel', 'kdsubkel', 'kdsubsubkel', 'nmsubsubkel')->orderBy('kdbid')->orderBy('kdkel')->orderBy('kdsubkel')->orderBy('kdsubsubkel')->get();

        // Create lookup maps for names
        $bidNames = [];
        foreach ($masterBid as $bid) {
            $bidNames[$bid->kdbid] = $bid->nmbid;
        }

        $kelNames = [];
        foreach ($masterKel as $kel) {
            $kelNames["{$kel->kdbid}_{$kel->kdkel}"] = $kel->nmkel;
        }

        $subkelNames = [];
        foreach ($masterSubKel as $subkel) {
            $subkelNames["{$subkel->kdbid}_{$subkel->kdkel}_{$subkel->kdsubkel}"] = $subkel->nmsubkel;
        }

        $subsubkelNames = [];
        foreach ($masterSubSubKel as $subsubkel) {
            $subsubkelNames["{$subsubkel->kdbid}_{$subsubkel->kdkel}_{$subsubkel->kdsubkel}_{$subsubkel->kdsubsubkel}"] = $subsubkel->nmsubsubkel;
        }

        // Create spreadsheet
        $spreadsheet = new Spreadsheet;

        // ========== Sheet 1: Data Barang ==========
        $sheetBarang = $spreadsheet->getActiveSheet();
        $sheetBarang->setTitle('Data Kodefikasi');

        // Headers
        $headers = ['ID Barang', 'Nama Barang', 'Merk', 'Kode BID', 'Kode KEL', 'Kode SUBKEL', 'Kode SUBSUBKEL', 'Index', 'Kodefikasi Baru', 'Kode Barang Baru', 'Kodefikasi Saat Ini', 'Kode Barang Saat Ini'];
        $sheetBarang->fromArray($headers, null, 'A1');

        // Style header
        $sheetBarang->getStyle('A1:L1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '10B981']],
            'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN]],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
        ]);

        // Style input columns (D-H) with different color to indicate editable
        $sheetBarang->getStyle('D1:H1')->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '6366F1']],
        ]);

        // Style calculated columns (I-J) with different color
        $sheetBarang->getStyle('I1:J1')->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '8B5CF6']],
        ]);

        // Fill data with "Kode - Nama" format for existing values
        $rowNum = 2;
        foreach ($barangList as $barang) {
            // Parse existing kodefikasi (format: 1.BID.KEL.SUBKEL.SUBSUBKEL)
            $kodefikasi = $barang->kodefikasi_barang ?? '';
            $kodeBarang = $barang->kode_barang ?? '';

            $bidVal = '';
            $kelVal = '';
            $subkelVal = '';
            $subsubkelVal = '';
            $indexVal = '';

            if (! empty($kodefikasi)) {
                $parts = explode('.', $kodefikasi);
                if (count($parts) >= 5 && $parts[0] === '1') {
                    $bidCode = $parts[1] ?? '';
                    $kelCode = $parts[2] ?? '';
                    $subkelCode = $parts[3] ?? '';
                    $subsubkelCode = $parts[4] ?? '';

                    // Format as "Kode - Nama"
                    if (! empty($bidCode) && isset($bidNames[$bidCode])) {
                        $bidVal = "{$bidCode} - {$bidNames[$bidCode]}";
                    }
                    if (! empty($kelCode) && isset($kelNames["{$bidCode}_{$kelCode}"])) {
                        $kelVal = "{$kelCode} - {$kelNames["{$bidCode}_{$kelCode}"]}";
                    }
                    if (! empty($subkelCode) && isset($subkelNames["{$bidCode}_{$kelCode}_{$subkelCode}"])) {
                        $subkelVal = "{$subkelCode} - {$subkelNames["{$bidCode}_{$kelCode}_{$subkelCode}"]}";
                    }
                    if (! empty($subsubkelCode) && isset($subsubkelNames["{$bidCode}_{$kelCode}_{$subkelCode}_{$subsubkelCode}"])) {
                        $subsubkelVal = "{$subsubkelCode} - {$subsubkelNames["{$bidCode}_{$kelCode}_{$subkelCode}_{$subsubkelCode}"]}";
                    }
                }
            }

            // Extract existing index from kode_barang (format: 1.BID.KEL.SUBKEL.SUBSUBKEL.INDEX)
            if (! empty($kodeBarang)) {
                $kodeParts = explode('.', $kodeBarang);
                if (count($kodeParts) >= 6) {
                    $indexVal = $kodeParts[5] ?? '';
                }
            }

            $sheetBarang->setCellValue("A{$rowNum}", $barang->id_barang);
            $sheetBarang->setCellValue("B{$rowNum}", $barang->nama_barang);
            $sheetBarang->setCellValue("C{$rowNum}", $barang->merk);
            $sheetBarang->setCellValue("D{$rowNum}", $bidVal);
            $sheetBarang->setCellValue("E{$rowNum}", $kelVal);
            $sheetBarang->setCellValue("F{$rowNum}", $subkelVal);
            $sheetBarang->setCellValue("G{$rowNum}", $subsubkelVal);
            $sheetBarang->setCellValue("H{$rowNum}", $indexVal);

            // Formula for Kodefikasi Baru (I): extracts codes and formats as 1.BID.KEL.SUBKEL.SUBSUBKEL
            $kodefikasiFormula = '=IF(OR(D'.$rowNum.'="",E'.$rowNum.'="",F'.$rowNum.'="",G'.$rowNum.'=""),"-","1."&LEFT(D'.$rowNum.',FIND(" ",D'.$rowNum.'&" ")-1)&"."&LEFT(E'.$rowNum.',FIND(" ",E'.$rowNum.'&" ")-1)&"."&LEFT(F'.$rowNum.',FIND(" ",F'.$rowNum.'&" ")-1)&"."&LEFT(G'.$rowNum.',FIND(" ",G'.$rowNum.'&" ")-1))';
            $sheetBarang->setCellValue("I{$rowNum}", $kodefikasiFormula);

            // Formula for Kode Barang Baru (J): kodefikasi + index (formatted as 5 digits)
            $kodeBarangFormula = '=IF(OR(D'.$rowNum.'="",E'.$rowNum.'="",F'.$rowNum.'="",G'.$rowNum.'="",H'.$rowNum.'=""),"-",I'.$rowNum.'&"."&TEXT(H'.$rowNum.',"00000"))';
            $sheetBarang->setCellValue("J{$rowNum}", $kodeBarangFormula);

            // Existing values
            $sheetBarang->setCellValue("K{$rowNum}", $kodefikasi);
            $sheetBarang->setCellValue("L{$rowNum}", $kodeBarang);

            $rowNum++;
        }

        $lastRow = $rowNum - 1;

        // Set column widths for better display
        $sheetBarang->getColumnDimension('A')->setWidth(12);
        $sheetBarang->getColumnDimension('B')->setAutoSize(true);
        $sheetBarang->getColumnDimension('C')->setAutoSize(true);
        $sheetBarang->getColumnDimension('D')->setWidth(35);
        $sheetBarang->getColumnDimension('E')->setWidth(35);
        $sheetBarang->getColumnDimension('F')->setWidth(35);
        $sheetBarang->getColumnDimension('G')->setWidth(40);
        $sheetBarang->getColumnDimension('H')->setWidth(10);
        $sheetBarang->getColumnDimension('I')->setWidth(25);
        $sheetBarang->getColumnDimension('J')->setWidth(28);
        $sheetBarang->getColumnDimension('K')->setWidth(22);
        $sheetBarang->getColumnDimension('L')->setWidth(25);

        // Style columns
        $sheetBarang->getStyle('A2:C'.$rowNum)->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F3F4F6']],
        ]);
        $sheetBarang->getStyle('D2:H'.$rowNum)->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EDE9FE']],
        ]);
        $sheetBarang->getStyle('I2:J'.$rowNum)->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'DDD6FE']],
        ]);
        $sheetBarang->getStyle('K2:L'.$rowNum)->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'FEF3C7']],
        ]);

        // ========== Sheet 2: Lists (Hidden - for Named Ranges) ==========
        $sheetLists = $spreadsheet->createSheet();
        $sheetLists->setTitle('Lists');

        // Prepare grouped data for cascading dropdowns with "Kode - Nama" format
        $kelByBid = [];
        foreach ($masterKel as $kel) {
            $kelByBid[$kel->kdbid][] = "{$kel->kdkel} - {$kel->nmkel}";
        }

        $subkelByBidKel = [];
        foreach ($masterSubKel as $subkel) {
            $key = $subkel->kdbid.'_'.$subkel->kdkel;
            $subkelByBidKel[$key][] = "{$subkel->kdsubkel} - {$subkel->nmsubkel}";
        }

        $subsubkelByBidKelSubkel = [];
        foreach ($masterSubSubKel as $subsubkel) {
            $key = $subsubkel->kdbid.'_'.$subsubkel->kdkel.'_'.$subsubkel->kdsubkel;
            $subsubkelByBidKelSubkel[$key][] = "{$subsubkel->kdsubsubkel} - {$subsubkel->nmsubsubkel}";
        }

        // Write BID list with "Kode - Nama" format (Column A)
        $sheetLists->setCellValue('A1', 'BID_LIST');
        $bidListRow = 2;
        foreach ($masterBid as $bid) {
            $sheetLists->setCellValue("A{$bidListRow}", "{$bid->kdbid} - {$bid->nmbid}");
            $bidListRow++;
        }
        // Create Named Range for BID
        $spreadsheet->addNamedRange(new \PhpOffice\PhpSpreadsheet\NamedRange(
            'BID_LIST',
            $sheetLists,
            '$A$2:$A$'.($bidListRow - 1)
        ));

        // Write KEL lists per BID (Starting from Column B)
        $colIndex = 2; // Column B
        foreach ($kelByBid as $bidCode => $kelItems) {
            $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIndex);
            $sheetLists->setCellValue("{$colLetter}1", "KEL_{$bidCode}");

            $kelListRow = 2;
            foreach ($kelItems as $kelItem) {
                $sheetLists->setCellValue("{$colLetter}{$kelListRow}", $kelItem);
                $kelListRow++;
            }

            // Create Named Range for this KEL list
            $spreadsheet->addNamedRange(new \PhpOffice\PhpSpreadsheet\NamedRange(
                "KEL_{$bidCode}",
                $sheetLists,
                "\${$colLetter}\$2:\${$colLetter}\$".($kelListRow - 1)
            ));

            $colIndex++;
        }

        // Write SUBKEL lists per BID_KEL
        foreach ($subkelByBidKel as $bidKelKey => $subkelItems) {
            $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIndex);
            $rangeName = 'SUBKEL_'.$bidKelKey;
            $sheetLists->setCellValue("{$colLetter}1", $rangeName);

            $subkelListRow = 2;
            foreach ($subkelItems as $subkelItem) {
                $sheetLists->setCellValue("{$colLetter}{$subkelListRow}", $subkelItem);
                $subkelListRow++;
            }

            // Create Named Range
            $spreadsheet->addNamedRange(new \PhpOffice\PhpSpreadsheet\NamedRange(
                $rangeName,
                $sheetLists,
                "\${$colLetter}\$2:\${$colLetter}\$".($subkelListRow - 1)
            ));

            $colIndex++;
        }

        // Write SUBSUBKEL lists per BID_KEL_SUBKEL
        foreach ($subsubkelByBidKelSubkel as $bidKelSubkelKey => $subsubkelItems) {
            $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIndex);
            $rangeName = 'SUBSUBKEL_'.$bidKelSubkelKey;
            $sheetLists->setCellValue("{$colLetter}1", $rangeName);

            $subsubkelListRow = 2;
            foreach ($subsubkelItems as $subsubkelItem) {
                $sheetLists->setCellValue("{$colLetter}{$subsubkelListRow}", $subsubkelItem);
                $subsubkelListRow++;
            }

            // Create Named Range
            $spreadsheet->addNamedRange(new \PhpOffice\PhpSpreadsheet\NamedRange(
                $rangeName,
                $sheetLists,
                "\${$colLetter}\$2:\${$colLetter}\$".($subsubkelListRow - 1)
            ));

            $colIndex++;
        }

        // Hide the Lists sheet
        $sheetLists->setSheetState(\PhpOffice\PhpSpreadsheet\Worksheet\Worksheet::SHEETSTATE_HIDDEN);

        // ========== Apply Cascading Data Validation ==========
        // Formula to extract code: LEFT(cell, FIND(" ", cell&" ")-1)
        // This extracts characters before the first space (e.g., "01" from "01 - Name")
        for ($row = 2; $row <= $lastRow; $row++) {
            // BID dropdown - simple list
            $bidValidation = $sheetBarang->getCell("D{$row}")->getDataValidation();
            $bidValidation->setType(\PhpOffice\PhpSpreadsheet\Cell\DataValidation::TYPE_LIST);
            $bidValidation->setFormula1('BID_LIST');
            $bidValidation->setAllowBlank(true);
            $bidValidation->setShowDropDown(true);
            $bidValidation->setShowErrorMessage(true);
            $bidValidation->setError('Pilih dari daftar');
            $bidValidation->setPromptTitle('Bidang');
            $bidValidation->setPrompt('Pilih Bidang dari dropdown');
            $bidValidation->setShowInputMessage(true);

            // KEL dropdown - depends on BID (extract code from D using LEFT+FIND)
            $kelValidation = $sheetBarang->getCell("E{$row}")->getDataValidation();
            $kelValidation->setType(\PhpOffice\PhpSpreadsheet\Cell\DataValidation::TYPE_LIST);
            $kelValidation->setFormula1('INDIRECT("KEL_"&LEFT(D'.$row.',FIND(" ",D'.$row.'&" ")-1))');
            $kelValidation->setAllowBlank(true);
            $kelValidation->setShowDropDown(true);
            $kelValidation->setShowErrorMessage(true);
            $kelValidation->setError('Pilih dari daftar sesuai BID');
            $kelValidation->setPromptTitle('Kelompok');
            $kelValidation->setPrompt('Pilih Kelompok (berdasarkan BID)');
            $kelValidation->setShowInputMessage(true);

            // SUBKEL dropdown - depends on BID_KEL
            $subkelValidation = $sheetBarang->getCell("F{$row}")->getDataValidation();
            $subkelValidation->setType(\PhpOffice\PhpSpreadsheet\Cell\DataValidation::TYPE_LIST);
            $subkelValidation->setFormula1('INDIRECT("SUBKEL_"&LEFT(D'.$row.',FIND(" ",D'.$row.'&" ")-1)&"_"&LEFT(E'.$row.',FIND(" ",E'.$row.'&" ")-1))');
            $subkelValidation->setAllowBlank(true);
            $subkelValidation->setShowDropDown(true);
            $subkelValidation->setShowErrorMessage(true);
            $subkelValidation->setError('Pilih dari daftar sesuai BID & KEL');
            $subkelValidation->setPromptTitle('Sub Kelompok');
            $subkelValidation->setPrompt('Pilih Sub Kelompok (berdasarkan BID & KEL)');
            $subkelValidation->setShowInputMessage(true);

            // SUBSUBKEL dropdown - depends on BID_KEL_SUBKEL
            $subsubkelValidation = $sheetBarang->getCell("G{$row}")->getDataValidation();
            $subsubkelValidation->setType(\PhpOffice\PhpSpreadsheet\Cell\DataValidation::TYPE_LIST);
            $subsubkelValidation->setFormula1('INDIRECT("SUBSUBKEL_"&LEFT(D'.$row.',FIND(" ",D'.$row.'&" ")-1)&"_"&LEFT(E'.$row.',FIND(" ",E'.$row.'&" ")-1)&"_"&LEFT(F'.$row.',FIND(" ",F'.$row.'&" ")-1))');
            $subsubkelValidation->setAllowBlank(true);
            $subsubkelValidation->setShowDropDown(true);
            $subsubkelValidation->setShowErrorMessage(true);
            $subsubkelValidation->setError('Pilih dari daftar sesuai BID, KEL & SUBKEL');
            $subsubkelValidation->setPromptTitle('Sub Sub Kelompok');
            $subsubkelValidation->setPrompt('Pilih Sub Sub Kelompok');
            $subsubkelValidation->setShowInputMessage(true);
        }

        // ========== Sheet 3: Master BID (Reference) ==========
        $sheetBid = $spreadsheet->createSheet();
        $sheetBid->setTitle('Master BID');
        $sheetBid->fromArray(['Kode BID', 'Nama Bidang'], null, 'A1');
        $sheetBid->getStyle('A1:B1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '3B82F6']],
        ]);
        $bidRow = 2;
        foreach ($masterBid as $bid) {
            $sheetBid->setCellValue("A{$bidRow}", $bid->kdbid);
            $sheetBid->setCellValue("B{$bidRow}", $bid->nmbid);
            $bidRow++;
        }
        $sheetBid->getColumnDimension('A')->setAutoSize(true);
        $sheetBid->getColumnDimension('B')->setAutoSize(true);

        // ========== Sheet 4: Master KEL (Reference) ==========
        $sheetKel = $spreadsheet->createSheet();
        $sheetKel->setTitle('Master KEL');
        $sheetKel->fromArray(['Kode BID', 'Kode KEL', 'Nama Kelompok'], null, 'A1');
        $sheetKel->getStyle('A1:C1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '8B5CF6']],
        ]);
        $kelRow = 2;
        foreach ($masterKel as $kel) {
            $sheetKel->setCellValue("A{$kelRow}", $kel->kdbid);
            $sheetKel->setCellValue("B{$kelRow}", $kel->kdkel);
            $sheetKel->setCellValue("C{$kelRow}", $kel->nmkel);
            $kelRow++;
        }
        foreach (range('A', 'C') as $col) {
            $sheetKel->getColumnDimension($col)->setAutoSize(true);
        }

        // ========== Sheet 5: Master SUBKEL (Reference) ==========
        $sheetSubKel = $spreadsheet->createSheet();
        $sheetSubKel->setTitle('Master SUBKEL');
        $sheetSubKel->fromArray(['Kode BID', 'Kode KEL', 'Kode SUBKEL', 'Nama Sub Kelompok'], null, 'A1');
        $sheetSubKel->getStyle('A1:D1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'F59E0B']],
        ]);
        $subkelRow = 2;
        foreach ($masterSubKel as $subkel) {
            $sheetSubKel->setCellValue("A{$subkelRow}", $subkel->kdbid);
            $sheetSubKel->setCellValue("B{$subkelRow}", $subkel->kdkel);
            $sheetSubKel->setCellValue("C{$subkelRow}", $subkel->kdsubkel);
            $sheetSubKel->setCellValue("D{$subkelRow}", $subkel->nmsubkel);
            $subkelRow++;
        }
        foreach (range('A', 'D') as $col) {
            $sheetSubKel->getColumnDimension($col)->setAutoSize(true);
        }

        // ========== Sheet 6: Master SUBSUBKEL (Reference) ==========
        $sheetSubSubKel = $spreadsheet->createSheet();
        $sheetSubSubKel->setTitle('Master SUBSUBKEL');
        $sheetSubSubKel->fromArray(['Kode BID', 'Kode KEL', 'Kode SUBKEL', 'Kode SUBSUBKEL', 'Nama Sub Sub Kelompok'], null, 'A1');
        $sheetSubSubKel->getStyle('A1:E1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EF4444']],
        ]);
        $subsubkelRow = 2;
        foreach ($masterSubSubKel as $subsubkel) {
            $sheetSubSubKel->setCellValue("A{$subsubkelRow}", $subsubkel->kdbid);
            $sheetSubSubKel->setCellValue("B{$subsubkelRow}", $subsubkel->kdkel);
            $sheetSubSubKel->setCellValue("C{$subsubkelRow}", $subsubkel->kdsubkel);
            $sheetSubSubKel->setCellValue("D{$subsubkelRow}", $subsubkel->kdsubsubkel);
            $sheetSubSubKel->setCellValue("E{$subsubkelRow}", $subsubkel->nmsubsubkel);
            $subsubkelRow++;
        }
        foreach (range('A', 'E') as $col) {
            $sheetSubSubKel->getColumnDimension($col)->setAutoSize(true);
        }

        // ========== Sheet 7: Petunjuk ==========
        $sheetHelp = $spreadsheet->createSheet();
        $sheetHelp->setTitle('Petunjuk Pengisian');
        $instructions = [
            ['PETUNJUK PENGISIAN KODEFIKASI BARANG'],
            [''],
            ['FILE INI MENGGUNAKAN DROPDOWN BERTINGKAT (CASCADING DROPDOWN)'],
            [''],
            ['1. Sheet "Data Kodefikasi" berisi daftar barang yang akan diatur kodefikasinya'],
            ['2. Kolom A-C (ID, Nama, Merk) JANGAN DIUBAH - digunakan untuk identifikasi barang'],
            ['3. Isi kolom D-G dengan memilih dari DROPDOWN:'],
            ['   - Kode BID (D): Pilih BID terlebih dahulu'],
            ['   - Kode KEL (E): Dropdown otomatis berisi KEL sesuai BID yang dipilih'],
            ['   - Kode SUBKEL (F): Dropdown otomatis berisi SUBKEL sesuai BID+KEL'],
            ['   - Kode SUBSUBKEL (G): Dropdown otomatis berisi SUBSUBKEL sesuai BID+KEL+SUBKEL'],
            ['4. Kolom H-I menampilkan kodefikasi saat ini (hanya untuk referensi)'],
            ['5. Index barang akan digenerate otomatis oleh sistem'],
            [''],
            ['CARA PENGISIAN:'],
            ['1. Klik sel di kolom D (BID), pilih dari dropdown'],
            ['2. Setelah BID dipilih, klik sel di kolom E (KEL) - dropdown akan menampilkan KEL untuk BID tersebut'],
            ['3. Setelah KEL dipilih, klik sel di kolom F (SUBKEL) - dropdown akan menampilkan SUBKEL yang sesuai'],
            ['4. Setelah SUBKEL dipilih, klik sel di kolom G (SUBSUBKEL) - dropdown akan menampilkan SUBSUBKEL yang sesuai'],
            [''],
            ['PENTING:'],
            ['- Jika mengubah BID, KEL/SUBKEL/SUBSUBKEL harus dipilih ulang'],
            ['- Jika dropdown tidak muncul, pastikan level sebelumnya sudah dipilih'],
            ['- Sheet Master BID/KEL/SUBKEL/SUBSUBKEL berisi referensi nama lengkap'],
            [''],
            ['FORMAT KODEFIKASI:'],
            ['- Kodefikasi: 1.BID.KEL.SUBKEL.SUBSUBKEL'],
            ['- Kode Barang: 1.BID.KEL.SUBKEL.SUBSUBKEL.00001 (INDEX 5 digit)'],
        ];
        $helpRow = 1;
        foreach ($instructions as $line) {
            $sheetHelp->setCellValue("A{$helpRow}", $line[0] ?? '');
            $helpRow++;
        }
        $sheetHelp->getStyle('A1')->getFont()->setBold(true)->setSize(14);
        $sheetHelp->getColumnDimension('A')->setWidth(80);

        // Set active sheet to first
        $spreadsheet->setActiveSheetIndex(0);

        // Generate file
        $fileName = 'kodefikasi_barang_'.date('Y-m-d_His').'.xlsx';
        $writer = new Xlsx($spreadsheet);
        $tempFile = tempnam(sys_get_temp_dir(), 'kodefikasi_').'.xlsx';
        $writer->save($tempFile);

        ActivityLog::log(
            action: 'Download Template Kodefikasi',
            type: 'export',
            description: 'Mengunduh template kodefikasi barang untuk '.count($barangList).' barang',
            status: 'success'
        );

        return response()->file($tempFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="'.$fileName.'"',
        ])->deleteFileAfterSend(true);
    }

    /**
     * Upload dan update kodefikasi barang secara batch
     */
    public function uploadKodefikasi(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'data' => 'required|string',
        ]);

        if ($validator->fails()) {
            return back()->withErrors(['error' => 'Data tidak valid']);
        }

        try {
            $decoded = json_decode(base64_decode($request->input('data')), true);

            // Handle both formats: { items: [...] } or just [...]
            $items = $decoded['items'] ?? $decoded;

            if (! is_array($items) || empty($items)) {
                return back()->withErrors(['error' => 'Tidak ada data yang valid untuk diproses']);
            }

            // Pre-fetch master data untuk validasi
            $validBid = DB::table('persediaan_bid')->pluck('kdbid')->toArray();
            $validKelByBid = [];
            $validSubKelByBidKel = [];
            $validSubSubKelByBidKelSubKel = [];

            $kelData = DB::table('persediaan_kel')->get();
            foreach ($kelData as $kel) {
                $validKelByBid[$kel->kdbid][] = $kel->kdkel;
            }

            $subkelData = DB::table('persediaan_subkel')->get();
            foreach ($subkelData as $subkel) {
                $key = "{$subkel->kdbid}_{$subkel->kdkel}";
                $validSubKelByBidKel[$key][] = $subkel->kdsubkel;
            }

            $subsubkelData = DB::table('persediaan_subsubkel')->get();
            foreach ($subsubkelData as $subsubkel) {
                $key = "{$subsubkel->kdbid}_{$subsubkel->kdkel}_{$subsubkel->kdsubkel}";
                $validSubSubKelByBidKelSubKel[$key][] = $subsubkel->kdsubsubkel;
            }

            $successCount = 0;
            $errors = [];

            // First pass: Validate all items and group by kodefikasi for index generation
            $validatedItems = [];
            $kodefikasiGroups = [];

            $rowIndex = 0;
            foreach ($items as $item) {
                $rowNum = $rowIndex + 2; // Row number in Excel (1-indexed + header)
                $rowIndex++;

                // Skip jika tidak ada ID atau semua kode kosong
                $idBarang = $item['ID Barang'] ?? $item['id_barang'] ?? $item['id'] ?? null;
                if (empty($idBarang)) {
                    continue;
                }

                // Helper function to extract code from "Kode - Nama" format
                $extractCode = function ($value) {
                    $value = trim($value ?? '');
                    if (empty($value)) {
                        return '';
                    }
                    // If contains " - ", extract only the part before it
                    if (str_contains($value, ' - ')) {
                        return trim(explode(' - ', $value)[0]);
                    }

                    return $value;
                };

                $kodeBid = str_pad($extractCode($item['Kode BID'] ?? $item['kode_bid'] ?? ''), 2, '0', STR_PAD_LEFT);
                $kodeKel = str_pad($extractCode($item['Kode KEL'] ?? $item['kode_kel'] ?? ''), 2, '0', STR_PAD_LEFT);
                $kodeSubKel = str_pad($extractCode($item['Kode SUBKEL'] ?? $item['kode_subkel'] ?? ''), 2, '0', STR_PAD_LEFT);
                $kodeSubSubKel = str_pad($extractCode($item['Kode SUBSUBKEL'] ?? $item['kode_subsubkel'] ?? ''), 3, '0', STR_PAD_LEFT);
                $kodeIndex = str_pad(trim($item['Index'] ?? $item['index'] ?? ''), 5, '0', STR_PAD_LEFT);

                // Skip jika semua kode kosong
                if ($kodeBid === '00' && $kodeKel === '00' && $kodeSubKel === '00' && $kodeSubSubKel === '000') {
                    continue;
                }

                // Cari barang
                $barang = Persediaan::find($idBarang);
                if (! $barang) {
                    $errors[] = "Baris {$rowNum}: Barang dengan ID {$idBarang} tidak ditemukan";

                    continue;
                }

                // Validasi kode
                $validationErrors = [];

                // Validasi BID
                if ($kodeBid !== '00' && ! in_array($kodeBid, $validBid)) {
                    $validationErrors[] = "Kode BID '{$kodeBid}' tidak valid";
                }

                // Validasi KEL
                if ($kodeKel !== '00') {
                    if ($kodeBid === '00') {
                        $validationErrors[] = 'Kode BID harus diisi jika Kode KEL diisi';
                    } elseif (! isset($validKelByBid[$kodeBid]) || ! in_array($kodeKel, $validKelByBid[$kodeBid])) {
                        $validationErrors[] = "Kode KEL '{$kodeKel}' tidak valid untuk BID '{$kodeBid}'";
                    }
                }

                // Validasi SUBKEL
                if ($kodeSubKel !== '00') {
                    if ($kodeBid === '00' || $kodeKel === '00') {
                        $validationErrors[] = 'Kode BID dan KEL harus diisi jika Kode SUBKEL diisi';
                    } else {
                        $key = "{$kodeBid}_{$kodeKel}";
                        if (! isset($validSubKelByBidKel[$key]) || ! in_array($kodeSubKel, $validSubKelByBidKel[$key])) {
                            $validationErrors[] = "Kode SUBKEL '{$kodeSubKel}' tidak valid untuk BID '{$kodeBid}' KEL '{$kodeKel}'";
                        }
                    }
                }

                // Validasi SUBSUBKEL
                if ($kodeSubSubKel !== '000') {
                    if ($kodeBid === '00' || $kodeKel === '00' || $kodeSubKel === '00') {
                        $validationErrors[] = 'Kode BID, KEL, dan SUBKEL harus diisi jika Kode SUBSUBKEL diisi';
                    } else {
                        $key = "{$kodeBid}_{$kodeKel}_{$kodeSubKel}";
                        if (! isset($validSubSubKelByBidKelSubKel[$key]) || ! in_array($kodeSubSubKel, $validSubSubKelByBidKelSubKel[$key])) {
                            $validationErrors[] = "Kode SUBSUBKEL '{$kodeSubSubKel}' tidak valid untuk BID '{$kodeBid}' KEL '{$kodeKel}' SUBKEL '{$kodeSubKel}'";
                        }
                    }
                }

                // Validasi Index (opsional) - jika diisi harus berupa angka 1-99999
                $rawIndex = trim($item['Index'] ?? $item['index'] ?? '');
                $hasIndex = $rawIndex !== '' && $rawIndex !== '0' && $rawIndex !== '00' && $rawIndex !== '000' && $rawIndex !== '0000' && $rawIndex !== '00000';
                if ($hasIndex && ! is_numeric($rawIndex)) {
                    $validationErrors[] = 'Index harus berupa angka (1-99999)';
                }

                if (! empty($validationErrors)) {
                    $errors[] = "Baris {$rowNum} ({$barang->nama_barang}): ".implode(', ', $validationErrors);

                    continue;
                }

                // Proses jika kodefikasi lengkap (BID+KEL+SUBKEL+SUBSUBKEL), Index opsional
                if ($kodeBid !== '00' && $kodeKel !== '00' && $kodeSubKel !== '00' && $kodeSubSubKel !== '000') {
                    $kodefikasi = "1.{$kodeBid}.{$kodeKel}.{$kodeSubKel}.{$kodeSubSubKel}";

                    $validatedItems[] = [
                        'barang' => $barang,
                        'kodefikasi' => $kodefikasi,
                        'kode_barang' => $kodeIndex !== '00000' ? "{$kodefikasi}.{$kodeIndex}" : null,
                        'update_kode_barang' => $kodeIndex !== '00000',
                        'row' => $rowNum,
                    ];
                }
            }

            DB::beginTransaction();

            // Update items: selalu perbarui kodefikasi_barang, perbarui kode_barang hanya jika Index diisi
            foreach ($validatedItems as $validItem) {
                $barang = $validItem['barang'];

                $updateData = ['kodefikasi_barang' => $validItem['kodefikasi']];
                if ($validItem['update_kode_barang']) {
                    $updateData['kode_barang'] = $validItem['kode_barang'];
                }

                $barang->update($updateData);
                $successCount++;
            }

            DB::commit();

            ActivityLog::log(
                action: 'Upload Kodefikasi Batch',
                type: 'import',
                description: "Berhasil update kodefikasi untuk {$successCount} barang".(count($errors) > 0 ? ', '.count($errors).' error' : ''),
                status: count($errors) > 0 ? 'warning' : 'success',
                metadata: ['success' => $successCount, 'errors' => $errors]
            );

            $message = "Berhasil memperbarui kodefikasi untuk {$successCount} barang.";
            if (count($errors) > 0) {
                $errorList = implode("\n", array_slice($errors, 0, 10));
                if (count($errors) > 10) {
                    $errorList .= "\n... dan ".(count($errors) - 10).' error lainnya';
                }

                return back()->with('result', [
                    'success' => $successCount > 0,
                    'message' => $message,
                    'errors' => $errors,
                ]);
            }

            return back()->with('result', [
                'success' => true,
                'message' => $message,
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Upload kodefikasi error: '.$e->getMessage());

            return back()->withErrors(['error' => 'Terjadi kesalahan: '.$e->getMessage()]);
        }
    }
}

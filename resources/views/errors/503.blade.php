<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Maintenance Mode</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            max-width: 600px;
            width: 100%;
            padding: 40px;
            text-align: center;
            animation: fadeIn 0.6s ease-in-out;
        }

        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(-20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .image-container {
            margin-bottom: 30px;
            animation: float 3s ease-in-out infinite;
        }

        @keyframes float {
            0%, 100% {
                transform: translateY(0px);
            }
            50% {
                transform: translateY(-10px);
            }
        }

        .image-container img {
            max-width: 300px;
            width: 100%;
            height: auto;
            filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.1));
        }

        h1 {
            color: #667eea;
            font-size: 2.5rem;
            margin-bottom: 20px;
            font-weight: 700;
        }

        .message {
            color: #555;
            font-size: 1.2rem;
            line-height: 1.6;
            margin-bottom: 30px;
        }

        .info {
            background: #f8f9fa;
            border-left: 4px solid #667eea;
            padding: 15px 20px;
            border-radius: 8px;
            text-align: left;
            color: #666;
            font-size: 0.95rem;
            line-height: 1.5;
        }

        .info strong {
            color: #333;
            display: block;
            margin-bottom: 5px;
        }

        .refresh-btn {
            margin-top: 30px;
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            border-radius: 25px;
            text-decoration: none;
            font-weight: 600;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }

        .refresh-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
        }

        @media (max-width: 768px) {
            .container {
                padding: 30px 20px;
            }

            h1 {
                font-size: 2rem;
            }

            .message {
                font-size: 1rem;
            }

            .image-container img {
                max-width: 200px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="image-container">
            <img src="{{ asset('503.png') }}" alt="Maintenance" onerror="this.style.display='none'">
        </div>
        
        <h1>Mohon Maaf!</h1>
        
        <p class="message">
            Kami sedang melakukan peningkatan layanan untuk memberikan pengalaman yang lebih baik untuk Anda.
        </p>
        
        @php
            $defaultMessage = 'Sistem akan kembali aktif dalam waktu dekat. Terima kasih atas pengertian dan kesabaran Anda.';
            
            // Cek file storage terlebih dahulu (dari /mt form)
            if (\Storage::exists('framework/maintenance-message.txt')) {
                $maintenanceMessage = \Storage::get('framework/maintenance-message.txt');
            } 
            // Jika tidak ada, cek dari config (dari system settings)
            elseif (config('app.maintenance_message')) {
                $maintenanceMessage = config('app.maintenance_message');
            } 
            // Jika tidak ada, gunakan default
            else {
                $maintenanceMessage = $defaultMessage;
            }
        @endphp
        <div class="info">
            <strong>Informasi:</strong>
            {!! nl2br(e($maintenanceMessage)) !!}
        </div>

        <a href="{{ url('/') }}" class="refresh-btn" onclick="event.preventDefault(); location.reload();">
            Muat Ulang Halaman
        </a>
    </div>
</body>
</html>

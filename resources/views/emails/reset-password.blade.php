<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Reset Password</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
            border-radius: 8px;
        }
        .header {
            background-color: #2c3e50;
            color: white;
            padding: 20px;
            text-align: center;
            border-radius: 8px 8px 0 0;
        }
        .content {
            background-color: white;
            padding: 30px;
            border-radius: 0 0 8px 8px;
        }
        .button {
            display: inline-block;
            background-color: #3498db;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 4px;
            margin: 20px 0;
        }
        .button:hover {
            background-color: #2980b9;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 12px;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Sistem Manajemen Persediaan</h1>
        </div>
        <div class="content">
            <h2>Reset Password Anda</h2>
            
            <p>Halo {{ $user->name }},</p>
            
            <p>Kami menerima permintaan untuk mereset password akun Anda. Jika Anda tidak membuat permintaan ini, abaikan email ini.</p>
            
            <p>Untuk mengatur password baru Anda, klik tombol di bawah:</p>
            
            <center>
                <a href="{{ $resetUrl }}" class="button">Reset Password</a>
            </center>
            
            <p>Atau salin dan tempel URL berikut di browser Anda:</p>
            <p style="word-break: break-all; background-color: #f0f0f0; padding: 10px; border-radius: 4px;">
                {{ $resetUrl }}
            </p>
            
            <p>Link ini akan berlaku selama 60 menit.</p>
            
            <p>Data akun Anda:</p>
            <ul style="background-color: #f9f9f9; padding: 15px; border-radius: 4px;">
                <li><strong>Username:</strong> {{ $user->username }}</li>
                <li><strong>Email:</strong> {{ $user->email }}</li>
                <li><strong>Nama:</strong> {{ $user->name }}</li>
            </ul>
            
            <div class="footer">
                <p>Jika Anda tidak melakukan permintaan ini, silakan abaikan email ini.</p>
                <p>Sistem Manajemen Persediaan &copy; 2026 - Semua hak dilindungi</p>
            </div>
        </div>
    </div>
</body>
</html>

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        {{-- Load localStorage theme preference BEFORE rendering styles --}}
        <script>
            (function() {
                const savedAppearance = localStorage.getItem('appearance');
                const cookieAppearance = '{{ $appearance ?? "system" }}';
                const appearanceToUse = savedAppearance || cookieAppearance;

                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                const isDark = appearanceToUse === 'dark' || (appearanceToUse === 'system' && prefersDark);

                console.log('[Theme Init]', {
                    savedAppearance,
                    cookieAppearance,
                    appearanceToUse,
                    prefersDark,
                    isDark
                });

                // Force remove or add dark class explicitly
                if (isDark) {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
                
                console.log('[Theme Init] classList:', document.documentElement.className);
                console.log('[Theme Init] Has dark:', document.documentElement.classList.contains('dark'));
                
                document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
                document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }
        </style>

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <link rel="icon" href="/favicon.ico/?v=20260206" sizes="any">
        <link rel="icon" href="/favicon.svg/?v=20260206" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600" rel="stylesheet" />

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>

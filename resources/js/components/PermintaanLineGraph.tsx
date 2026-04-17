import { CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Title, Tooltip } from 'chart.js';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export interface StatPermintaan {
    tanggal: string;
    total: number;
    diajukan: number;
    pending: number;
    selesai: number;
    ditolak: number;
}

export default function PermintaanLineGraph({ data, className }: { data: StatPermintaan[]; className?: string }) {
    const labels = data.map((d) => dayjs(d.tanggal).locale('id').format('dddd, DD MMMM YYYY'));

    const commonLineStyle = {
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 2,
        pointHoverRadius: 5,
        pointHitRadius: 18,
    };

    const chartData = {
        labels,
        datasets: [
            {
                label: 'Total Pengajuan',
                data: data.map((d) => d.total),
                borderColor: '#0ea5e9',
                backgroundColor: 'rgba(14,165,233,0.1)',
                fill: true,
                ...commonLineStyle,
            },
            {
                label: 'Draft',
                data: data.map((d) => d.diajukan),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59,130,246,0.08)',
                fill: false,
                ...commonLineStyle,
            },
            {
                label: 'Pending',
                data: data.map((d) => d.pending),
                borderColor: '#f59e0b',
                backgroundColor: 'rgba(245,158,11,0.08)',
                fill: false,
                ...commonLineStyle,
            },
            {
                label: 'Selesai',
                data: data.map((d) => d.selesai),
                borderColor: '#22c55e',
                backgroundColor: 'rgba(34,197,94,0.08)',
                fill: false,
                ...commonLineStyle,
            },
            {
                label: 'Ditolak',
                data: data.map((d) => d.ditolak),
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239,68,68,0.08)',
                fill: false,
                ...commonLineStyle,
            },
        ],
    };
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index' as const,
            intersect: false,
        },
        plugins: {
            legend: {
                position: 'bottom' as const,
                labels: {
                    usePointStyle: true,
                    pointStyle: 'circle' as const,
                    boxWidth: 10,
                    padding: 16,
                    font: {
                        size: 11,
                        weight: '600' as const,
                    },
                },
            },
            title: {
                display: true,
                text: 'Tren Permintaan Barang',
                font: {
                    size: 14,
                    weight: '700' as const,
                },
                padding: {
                    top: 8,
                    bottom: 16,
                },
            },
            tooltip: {
                backgroundColor: 'rgba(17,24,39,0.92)',
                titleFont: {
                    size: 12,
                    weight: '700' as const,
                },
                bodyFont: {
                    size: 11,
                },
                padding: 12,
                cornerRadius: 10,
            },
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Tanggal',
                },
                grid: {
                    display: false,
                },
                ticks: {
                    autoSkip: true,
                    maxRotation: 0,
                    minRotation: 0,
                    maxTicksLimit: 8,
                    font: {
                        size: 10,
                    },
                },
            },
            y: {
                title: {
                    display: true,
                    text: 'Jumlah Permintaan',
                },
                beginAtZero: true,
                grid: {
                    color: 'rgba(148,163,184,0.15)',
                },
                ticks: {
                    precision: 0,
                    font: {
                        size: 10,
                    },
                },
            },
        },
    };
    return (
        <div className={className} style={{ width: '100%', height: '300px' }}>
            <Line data={chartData} options={options} style={{ width: '100%', height: '100%' }} />
        </div>
    );
}

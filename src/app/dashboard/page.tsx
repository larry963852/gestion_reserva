"use client";

import { useState, useEffect } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

import { Pie, Bar} from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

// Tipos
type Reserva = {
    id: number;
    customer: string;
    numberOfPerson: number;
    dateRegister: string;
    hourRegister: string;
    state: string;
    createdAt: string;
};

type Estadisticas = {
    total: number;
    pendientes: number;
    confirmadas: number;
    canceladas: number;
    completadas: number;
    promedioPersonas: number;
}

type ReservasPorFecha = {
    fecha: string;
    cantidad: number;
    confirmadas: number;
    pendientes: number;
    canceladas: number;
    completadas: number;
}

// Constantes
const ESTADOS = {
    PENDING: 'PENDING',
    CONFIRMATION: 'CONFIRMATION',
    CANCELATION: 'CANCELATION',
    COMPLETE: 'COMPLETE'
} as const;

const FILTROS = {
    TODOS: 'todos',
    HOY: 'hoy',
    SIETE_DIAS: '7dias',
    TREINTA_DIAS: '30dias',
    PERSONALIZADO: 'personalizado'
} as const;

const COLORES = {
    confirmadas: 'rgba(75, 192, 192, 0.8)',
    pendientes: 'rgba(255, 206, 86, 0.8)',
    canceladas: 'rgba(255, 99, 132, 0.8)',
    completadas: 'rgba(54, 162, 235, 0.8)',
    barras: 'rgba(54, 162, 235, 0.8)'
};

export default function DashboardPage() {
    const [reservas, setReservas] = useState<Reserva[]>([]);
    const [stats, setStats] = useState<Estadisticas | null>(null);
    const [reservasPorFecha, setReservasPorFecha] = useState<ReservasPorFecha[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filtroActivo, setFiltroActivo] = useState<string>(FILTROS.TODOS);
    const [fechaInicio, setFechaInicio] = useState<string>('');
    const [fechaFin, setFechaFin] = useState<string>('');

    // Funciones auxiliares
    const contarPorEstado = (data: Reserva[], estado: string) => 
        data.filter(r => r.state === estado).length;

    const calcularEstadisticas = (data: Reserva[]): Estadisticas => {
        if (data.length === 0) {
            return { total: 0, pendientes: 0, confirmadas: 0, canceladas: 0, completadas: 0, promedioPersonas: 0 };
        }

        const total = data.length;
        const totalPersonas = data.reduce((sum, r) => sum + r.numberOfPerson, 0);
        
        return {
            total,
            pendientes: contarPorEstado(data, ESTADOS.PENDING),
            confirmadas: contarPorEstado(data, ESTADOS.CONFIRMATION),
            canceladas: contarPorEstado(data, ESTADOS.CANCELATION),
            completadas: contarPorEstado(data, ESTADOS.COMPLETE),
            promedioPersonas: parseFloat((totalPersonas / total).toFixed(1))
        };
    };

    const agruparPorFechas = (data: Reserva[]): ReservasPorFecha[] => {
        const reservasPorFechaMap = new Map<string, ReservasPorFecha>();
        
        data.forEach(reserva => {
            const fecha = new Date(reserva.dateRegister).toLocaleDateString('es-ES');
            
            if (!reservasPorFechaMap.has(fecha)) {
                reservasPorFechaMap.set(fecha, {
                    fecha,
                    cantidad: 0,
                    confirmadas: 0,
                    pendientes: 0,
                    canceladas: 0,
                    completadas: 0
                });
            }
            
            const item = reservasPorFechaMap.get(fecha)!;
            item.cantidad++;
            
            switch (reserva.state) {
                case ESTADOS.CONFIRMATION: item.confirmadas++; break;
                case ESTADOS.PENDING: item.pendientes++; break;
                case ESTADOS.CANCELATION: item.canceladas++; break;
                case ESTADOS.COMPLETE: item.completadas++; break;
            }
        });
        
        return Array.from(reservasPorFechaMap.values())
            .sort((a, b) => new Date(a.fecha.split('/').reverse().join('-')).getTime() - 
                           new Date(b.fecha.split('/').reverse().join('-')).getTime());
    };

    const procesarDatos = (data: Reserva[]) => {
        setStats(calcularEstadisticas(data));
        setReservasPorFecha(agruparPorFechas(data));
    };
    
    const getReservas = async (params?: string) => {
        setIsLoading(true);
        try {
            const url = params ? `/api/get-reserva?${params}` : '/api/get-reserva';
            const response = await fetch(url);
            if (!response.ok) throw new Error('Error al obtener las reservas');
            const result = await response.json();
            const data = result.data || [];
            setReservas(data);
            procesarDatos(data);
        } catch (error) {
            console.error("Error al obtener datos desde la API:", error);
            setReservas([]);
        } finally {
            setIsLoading(false);
        }
    };

    const construirParametros = (filtro: string): string => {
        const parametros: Record<string, string> = {
            [FILTROS.HOY]: 'diasAtras=0',
            [FILTROS.SIETE_DIAS]: 'diasAtras=7',
            [FILTROS.TREINTA_DIAS]: 'diasAtras=30'
        };

        if (filtro === FILTROS.PERSONALIZADO && fechaInicio && fechaFin) {
            return `fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;
        }

        return parametros[filtro] || '';
    };

    const aplicarFiltro = (filtro: string) => {
        setFiltroActivo(filtro);
        const params = construirParametros(filtro);
        getReservas(params);
    };

    useEffect(() => {
        getReservas();
    }, []);

    // Configuraciones de gráficos
    const opcionesGraficos = {
        pastel: {
            responsive: true,
            plugins: {
                legend: { position: 'right' as const, labels: { padding: 20, font: { size: 14 } } },
                title: { display: true, text: 'Distribución de Estados de Reserva', font: { size: 18 } }
            }
        },
        barras: {
            responsive: true,
            plugins: { legend: { display: false } }
        },
        lineas: {
            responsive: true,
            plugins: { legend: { position: 'top' as const } },
            scales: { y: { beginAtZero: true } }
        }
    };

    // Datos de gráficos
    const datosGraficos = {
        pastel: {
            labels: ['Confirmadas', 'Pendientes', 'Canceladas', 'Completadas'],
            datasets: [{
                label: '# de Reservas',
                data: stats ? [stats.confirmadas, stats.pendientes, stats.canceladas, stats.completadas] : [],
                backgroundColor: [COLORES.confirmadas, COLORES.pendientes, COLORES.canceladas, COLORES.completadas],
                borderColor: ['rgba(255, 255, 255, 1)'],
                borderWidth: 2
            }]
        },
        barras: {
            labels: reservasPorFecha.map(item => item.fecha),
            datasets: [{
                label: 'Total Reservas',
                data: reservasPorFecha.map(item => item.cantidad),
                backgroundColor: COLORES.barras
            }]
        },
        lineas: {
            labels: reservasPorFecha.map(item => item.fecha),
            datasets: [
                { label: 'Confirmadas', data: reservasPorFecha.map(item => item.confirmadas), borderColor: 'rgba(75, 192, 192, 1)', backgroundColor: 'rgba(75, 192, 192, 0.2)', tension: 0.1 },
                { label: 'Pendientes', data: reservasPorFecha.map(item => item.pendientes), borderColor: 'rgba(255, 206, 86, 1)', backgroundColor: 'rgba(255, 206, 86, 0.2)', tension: 0.1 },
                { label: 'Canceladas', data: reservasPorFecha.map(item => item.canceladas), borderColor: 'rgba(255, 99, 132, 1)', backgroundColor: 'rgba(255, 99, 132, 0.2)', tension: 0.1 },
                { label: 'Completadas', data: reservasPorFecha.map(item => item.completadas), borderColor: 'rgba(54, 162, 235, 1)', backgroundColor: 'rgba(54, 162, 235, 0.2)', tension: 0.1 }
            ]
        }
    };

    // Componentes de filtros
    const FiltroButton = ({ filtro, label, onClick }: { filtro: string; label: string; onClick: () => void }) => (
        <button 
            onClick={onClick}
            style={{
                ...buttonStyle, 
                backgroundColor: filtroActivo === filtro ? '#007bff' : '#6c757d'
            }}
        >
            {label}
        </button>
    );

    const EstadisticaCard = ({ titulo, valor }: { titulo: string; valor: number }) => (
        <div style={cardStyle}>
            <div style={cardTitle}>{titulo}</div>
            <div style={cardValue}>{valor}</div>
        </div>
    );

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <h1 style={{ borderBottom: '2px solid #ddd', paddingBottom: '10px', marginBottom: '20px' }}>
                Dashboard de Reservas
            </h1>
            
            {/* Filtros por fecha */}
            <div style={{ marginBottom: '30px', padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
                <h3>Filtrar por fechas:</h3>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '15px' }}>
                    <FiltroButton filtro={FILTROS.TODOS} label="Todas" onClick={() => aplicarFiltro(FILTROS.TODOS)} />
                    <FiltroButton filtro={FILTROS.HOY} label="Hoy" onClick={() => aplicarFiltro(FILTROS.HOY)} />
                    <FiltroButton filtro={FILTROS.SIETE_DIAS} label="Últimos 7 días" onClick={() => aplicarFiltro(FILTROS.SIETE_DIAS)} />
                    <FiltroButton filtro={FILTROS.TREINTA_DIAS} label="Últimos 30 días" onClick={() => aplicarFiltro(FILTROS.TREINTA_DIAS)} />
                </div>
                
                {/* Filtro personalizado */}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <label>Desde:</label>
                    <input 
                        type="date" 
                        value={fechaInicio}
                        onChange={(e) => setFechaInicio(e.target.value)}
                        style={inputStyle}
                    />
                    <label>Hasta:</label>
                    <input 
                        type="date" 
                        value={fechaFin}
                        onChange={(e) => setFechaFin(e.target.value)}
                        style={inputStyle}
                    />
                    <button 
                        onClick={() => aplicarFiltro(FILTROS.PERSONALIZADO)}
                        disabled={!fechaInicio || !fechaFin}
                        style={{
                            ...buttonStyle, 
                            backgroundColor: filtroActivo === FILTROS.PERSONALIZADO ? '#007bff' : '#28a745',
                            opacity: (!fechaInicio || !fechaFin) ? 0.5 : 1
                        }}
                    >
                        Aplicar fechas
                    </button>
                </div>
            </div>

            {/* Estadísticas */}
            {stats && (
                <div style={{ marginBottom: '30px' }}>
                    <h2 style={{ color: '#333' }}>Estadísticas Generales</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                        <EstadisticaCard titulo="Total de Reservas" valor={stats.total} />
                        <EstadisticaCard titulo="Reservas Confirmadas" valor={stats.confirmadas} />
                        <EstadisticaCard titulo="Reservas Pendientes" valor={stats.pendientes} />
                        <EstadisticaCard titulo="Reservas Canceladas" valor={stats.canceladas} />
                        <EstadisticaCard titulo="Reservas Completadas" valor={stats.completadas} />
                        <EstadisticaCard titulo="Media de Personas" valor={stats.promedioPersonas} />
                    </div>
                </div>
            )}

            {/* Gráficos */}
            {stats && !isLoading && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px', marginTop: '40px' }}>
                    {/* Gráfico de pastel */}
                    <div style={{ padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                        <Pie options={opcionesGraficos.pastel} data={datosGraficos.pastel} />
                    </div>
                    
                    {/* Gráfico de barras por fechas */}
                    {reservasPorFecha.length > 0 && (
                        <div style={{ padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                            <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>Reservas por Fecha</h3>
                            <Bar data={datosGraficos.barras} options={opcionesGraficos.barras} />
                        </div>
                    )}
            
                </div>
            )}

            {isLoading && (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                    <p>Cargando datos...</p>
                </div>
            )}
        </div>
    );
}

// Estilos
const cardStyle: React.CSSProperties = {
  backgroundColor: '#f8f9fa',
  padding: '20px',
  borderRadius: '8px',
  textAlign: 'center',
  boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
};

const cardTitle: React.CSSProperties = {
  fontSize: '16px',
  color: '#6c757d',
  marginBottom: '10px'
};

const cardValue: React.CSSProperties = {
  fontSize: '32px',
  fontWeight: 'bold',
  color: '#343a40'
};

const buttonStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: '4px',
  color: 'white',
  cursor: 'pointer',
  fontSize: '14px'
};

const inputStyle: React.CSSProperties = {
  padding: '8px',
  border: '1px solid #ddd',
  borderRadius: '4px',
  fontSize: '14px'
};
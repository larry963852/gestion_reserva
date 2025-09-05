import prisma from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const fechaInicio = searchParams.get('fechaInicio')
        const fechaFin = searchParams.get('fechaFin')
        const diasAtras = searchParams.get('diasAtras')

        let filtroFecha = {}

        // Si se proporciona un número de días atrás
        if (diasAtras) {
            const dias = parseInt(diasAtras)
            const fechaLimite = new Date()
            fechaLimite.setDate(fechaLimite.getDate() - dias)
            
            filtroFecha = {
                dateRegister: {
                    gte: fechaLimite
                }
            }
        }
        // Si se proporcionan fechas específicas
        else if (fechaInicio || fechaFin) {
            if (fechaInicio && fechaFin) {
                filtroFecha = {
                    dateRegister: {
                        gte: new Date(fechaInicio),
                        lte: new Date(fechaFin)
                    }
                }
            } else if (fechaInicio) {
                filtroFecha = {
                    dateRegister: {
                        gte: new Date(fechaInicio)
                    }
                }
            } else if (fechaFin) {
                filtroFecha = {
                    dateRegister: {
                        lte: new Date(fechaFin)
                    }
                }
            }
        }

        const reservas = await prisma?.reserva.findMany({
            where: filtroFecha,
            orderBy:[
                {
                    dateRegister: 'desc'
                },
                {
                    hourRegister: 'desc'
                }
            ]
        })

        return Response.json({
            data: reservas,
            success: true,
        })
    } catch (error) {
        console.error('Error en la API:', error)
        return Response.json({
            data: [],
            success: false,
            error: 'Error al obtener las reservas'
        }, { status: 500 })
    }
}
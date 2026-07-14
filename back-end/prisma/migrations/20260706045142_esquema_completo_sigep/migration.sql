-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('ENTRADA', 'SALIDA');

-- CreateEnum
CREATE TYPE "RolPersonal" AS ENUM ('DIRECTOR', 'JEFE_SEGURIDAD', 'SUPERVISOR', 'GUARDIA', 'ADMINISTRATIVO', 'TECNOLOGIA');

-- CreateEnum
CREATE TYPE "EstadoPersonal" AS ENUM ('ACTIVO', 'INACTIVO');

-- CreateEnum
CREATE TYPE "Turno" AS ENUM ('MANANA', 'TARDE', 'NOCHE');

-- CreateEnum
CREATE TYPE "TipoAlerta" AS ENUM ('AUSENCIA', 'FUGA', 'SISTEMA');

-- CreateEnum
CREATE TYPE "NivelAlerta" AS ENUM ('INFO', 'ADVERTENCIA', 'CRITICA');

-- AlterTable
ALTER TABLE "Asistencia" ADD COLUMN     "lectorId" TEXT,
ADD COLUMN     "tipoMovimiento" "TipoMovimiento";

-- AlterTable
ALTER TABLE "Preso" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateTable
CREATE TABLE "Personal" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellido" TEXT NOT NULL,
    "cargo" "RolPersonal" NOT NULL DEFAULT 'GUARDIA',
    "usuario" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "estado" "EstadoPersonal" NOT NULL DEFAULT 'ACTIVO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Personal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AsignacionGuardia" (
    "id" TEXT NOT NULL,
    "personalId" TEXT NOT NULL,
    "pabellonId" TEXT NOT NULL,
    "turno" "Turno" NOT NULL DEFAULT 'MANANA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AsignacionGuardia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Horario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "horaInicio" TEXT NOT NULL,
    "horaFin" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Horario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alerta" (
    "id" TEXT NOT NULL,
    "tipo" "TipoAlerta" NOT NULL DEFAULT 'AUSENCIA',
    "nivel" "NivelAlerta" NOT NULL DEFAULT 'ADVERTENCIA',
    "mensaje" TEXT NOT NULL,
    "presoId" TEXT,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "fechaHora" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alerta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Personal_codigo_key" ON "Personal"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Personal_usuario_key" ON "Personal"("usuario");

-- CreateIndex
CREATE UNIQUE INDEX "AsignacionGuardia_personalId_pabellonId_turno_key" ON "AsignacionGuardia"("personalId", "pabellonId", "turno");

-- CreateIndex
CREATE INDEX "Alerta_leida_fechaHora_idx" ON "Alerta"("leida", "fechaHora");

-- CreateIndex
CREATE INDEX "Asistencia_presoId_fechaHora_idx" ON "Asistencia"("presoId", "fechaHora");

-- AddForeignKey
ALTER TABLE "AsignacionGuardia" ADD CONSTRAINT "AsignacionGuardia_personalId_fkey" FOREIGN KEY ("personalId") REFERENCES "Personal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsignacionGuardia" ADD CONSTRAINT "AsignacionGuardia_pabellonId_fkey" FOREIGN KEY ("pabellonId") REFERENCES "Pabellon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerta" ADD CONSTRAINT "Alerta_presoId_fkey" FOREIGN KEY ("presoId") REFERENCES "Preso"("id") ON DELETE SET NULL ON UPDATE CASCADE;

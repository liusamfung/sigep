// back-end/prisma/seed.ts
// ─────────────────────────────────────────────────────────────
// RESET + ARRANQUE: vacía TODAS las tablas y deja únicamente el
// usuario administrador para poder iniciar sesión y construir el
// resto del sistema (pabellones, celdas, personal, internos) desde
// la propia aplicación. Pensado para el arranque con el lector real.
// ─────────────────────────────────────────────────────────────
import { PrismaClient, RolPersonal } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { randomBytes, scryptSync } from 'crypto';
import * as dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Hash de contraseña con scrypt (mismo formato que el backend).
function hashPassword(plano: string): string {
  const salt = randomBytes(16).toString('hex');
  const derivado = scryptSync(plano, salt, 64).toString('hex');
  return `${salt}:${derivado}`;
}

// Credenciales del administrador de arranque.
const ADMIN = {
  codigo: 'ADM001',
  nombre: 'Administrador',
  apellido: 'del Sistema',
  usuario: 'admin',
  password: 'admin123',
  cargo: RolPersonal.DIRECTOR,
};

async function main() {
  console.log('🧹 Vaciando TODAS las tablas del sistema...');
  // TRUNCATE con CASCADE elimina todo y respeta las llaves foráneas.
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Alerta", "Asistencia", "AsignacionGuardia", "Preso", "Celda", "Pabellon", "Personal", "Horario" RESTART IDENTITY CASCADE;',
  );
  console.log('   ✅ Base de datos vacía.');

  console.log('👤 Creando usuario administrador de arranque...');
  await prisma.personal.create({
    data: {
      codigo: ADMIN.codigo,
      nombre: ADMIN.nombre,
      apellido: ADMIN.apellido,
      usuario: ADMIN.usuario,
      cargo: ADMIN.cargo,
      passwordHash: hashPassword(ADMIN.password),
    },
  });

  console.log('   ✅ Administrador creado.');
  console.log('\n────────────────────────────────────────────');
  console.log('  SISTEMA LISTO — inicia sesión con:');
  console.log(`     Usuario:    ${ADMIN.usuario}`);
  console.log(`     Contraseña: ${ADMIN.password}`);
  console.log(`     Rol:        ${ADMIN.cargo}`);
  console.log('  (cámbiala luego desde Personal)');
  console.log('────────────────────────────────────────────\n');
}

main()
  .catch((e) => {
    console.error('❌ Error durante el reset:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

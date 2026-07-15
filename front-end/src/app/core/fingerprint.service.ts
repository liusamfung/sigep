import { Injectable } from '@angular/core';
import { dHashArchivo, redimensionarImagen, sha256Archivo } from './image.util';
import { CapturaHuella } from './models';

/**
 * Procesa una imagen de huella dactilar (sin lector físico):
 *  - calcula su código único e irrepetible (SHA-256 de los bytes),
 *  - genera una versión reducida de la imagen para mostrar/guardar.
 *
 * El código coincide exactamente con el que produce el agente Python para
 * la misma imagen, por lo que enrolamiento y marcación casan.
 */
@Injectable({ providedIn: 'root' })
export class FingerprintService {
  async procesarImagen(file: File): Promise<CapturaHuella> {
    if (!file.type.startsWith('image/')) {
      throw new Error('El archivo no es una imagen.');
    }
    const [huellaToken, huellaHash, huellaImagen] = await Promise.all([
      sha256Archivo(file), // hash exacto de los bytes (igual que en Python)
      dHashArchivo(file), // hash perceptual para similitud
      redimensionarImagen(file, 420, 0.85), // versión para mostrar
    ]);
    return { huellaToken, huellaHash, huellaImagen, nombreArchivo: file.name };
  }
}

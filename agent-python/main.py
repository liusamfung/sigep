"""
SIGEP · Agente del lector de huellas (SIMULADO por imagen)
==========================================================

No tenemos lector físico, así que hacemos la "finta" con IMÁGENES de huellas
dactilares (descargadas de internet). Cada imagen se convierte en un
CÓDIGO ÚNICO E IRREPETIBLE mediante SHA-256 de sus bytes. La misma imagen
produce siempre el mismo código, igual que un lector real produciría siempre
la misma plantilla para el mismo dedo.

Flujo de marcación (pase de lista):

    Imagen de huella  ──►  SHA-256 (código único)  ──►  POST /asistencias/marcar
                                                         El backend compara el
                                                         código con la base de datos.

El MISMO algoritmo (SHA-256 de los bytes del archivo) se usa en el navegador
al registrar al interno, por lo que los códigos coinciden exactamente.

Uso:
    python main.py                    # menú: elige una imagen de ./huellas/
    python main.py --imagen ruta.png  # marca asistencia con esa imagen
    python main.py --hash ruta.png    # solo muestra el código (para verificar)
    python main.py --url http://localhost:3000

Python 3.12+ · Requisitos: pip install -r requirements.txt
"""

from __future__ import annotations

import argparse
import hashlib
import sys
from pathlib import Path

try:
    import requests
except ImportError:  # pragma: no cover
    requests = None

# UTF-8 en consolas Windows (evita errores al imprimir emojis).
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # pragma: no cover
    pass


# --------------------------------------------------------------------------- #
# Configuración
# --------------------------------------------------------------------------- #
DEFAULT_API_URL = "http://localhost:3000"
ENDPOINT_MARCAR = "/asistencias/marcar"
LECTOR_ID = "LECTOR-SIMULADO-01"
CARPETA_HUELLAS = Path(__file__).parent / "huellas"
EXTENSIONES = {".png", ".jpg", ".jpeg", ".bmp", ".gif", ".webp"}
TIMEOUT = 5


# --------------------------------------------------------------------------- #
# Núcleo: imagen de huella → código único
# --------------------------------------------------------------------------- #
def codigo_de_huella(ruta: Path) -> str:
    """Convierte una imagen de huella en un código único e irrepetible (SHA-256)."""
    return hashlib.sha256(ruta.read_bytes()).hexdigest()


def listar_imagenes() -> list[Path]:
    if not CARPETA_HUELLAS.exists():
        return []
    return sorted(
        p for p in CARPETA_HUELLAS.iterdir() if p.suffix.lower() in EXTENSIONES
    )


# --------------------------------------------------------------------------- #
# Envío de marcación al backend
# --------------------------------------------------------------------------- #
def enviar_marcacion(api_url: str, ruta: Path) -> bool:
    if requests is None:
        print("[ERROR] Falta 'requests'. Ejecuta: pip install -r requirements.txt")
        return False
    if not ruta.exists():
        print(f"  ❌ No existe el archivo: {ruta}")
        return False

    codigo = codigo_de_huella(ruta)
    print(f"  🖼️  Huella: {ruta.name}")
    print(f"  🔑 Código único (SHA-256): {codigo[:32]}…")

    url = f"{api_url.rstrip('/')}{ENDPOINT_MARCAR}"
    try:
        resp = requests.post(
            url, json={"huellaToken": codigo, "lectorId": LECTOR_ID}, timeout=TIMEOUT
        )
    except requests.exceptions.ConnectionError:
        print(f"  ❌ No se pudo conectar con el backend en {api_url}. ¿Está corriendo?")
        return False
    except requests.exceptions.RequestException as exc:
        print(f"  ❌ Error de red: {exc}")
        return False

    if resp.status_code in (200, 201):
        data = resp.json()
        print(f"  ✅ Marcación aceptada · {data.get('movimiento', 'REGISTRADO')}")
        return True

    if resp.status_code == 404:
        print("  ⚠️  Esta huella no está registrada para ningún interno.")
    else:
        try:
            detalle = resp.json().get("message", "")
        except ValueError:
            detalle = resp.text
        print(f"  ⚠️  Rechazada (HTTP {resp.status_code}): {detalle}")
    return False


# --------------------------------------------------------------------------- #
# Modo interactivo
# --------------------------------------------------------------------------- #
def modo_interactivo(api_url: str) -> None:
    print("=" * 62)
    print(" SIGEP · Lector de huellas (simulado por imagen)".center(62))
    print("=" * 62)
    print(f" Backend: {api_url}")
    print(f" Carpeta de huellas: {CARPETA_HUELLAS}")
    print("=" * 62)

    while True:
        imagenes = listar_imagenes()
        print("\nHuellas disponibles en la carpeta 'huellas/':")
        if imagenes:
            for i, p in enumerate(imagenes, 1):
                print(f"  {i:>2}. {p.name}")
        else:
            print("  (vacío — coloca imágenes .png/.jpg de huellas en esa carpeta)")
        print("   r. Escribir la ruta de una imagen manualmente")
        print("   q. Salir")

        opcion = input("\n👉 Selección: ").strip().lower()
        if opcion in ("q", "salir", ""):
            print("Lector apagado. Hasta luego.")
            return
        if opcion == "r":
            ruta = input("   Ruta de la imagen: ").strip().strip('"')
            print()
            enviar_marcacion(api_url, Path(ruta))
            continue
        if opcion.isdigit() and 1 <= int(opcion) <= len(imagenes):
            print()
            enviar_marcacion(api_url, imagenes[int(opcion) - 1])
        else:
            print("  ⚠️  Opción no válida.")


# --------------------------------------------------------------------------- #
# Entrada principal
# --------------------------------------------------------------------------- #
def main() -> None:
    parser = argparse.ArgumentParser(
        description="Agente del lector de huellas SIGEP (simulado por imagen)"
    )
    parser.add_argument("--url", default=DEFAULT_API_URL, help="URL del backend NestJS")
    parser.add_argument("--imagen", help="Marca asistencia con esta imagen y termina")
    parser.add_argument(
        "--hash", dest="hash_only", help="Solo imprime el código SHA-256 de la imagen"
    )
    args = parser.parse_args()

    if args.hash_only:
        ruta = Path(args.hash_only)
        if not ruta.exists():
            print(f"No existe: {ruta}")
            sys.exit(1)
        print(codigo_de_huella(ruta))
        return
    if args.imagen:
        ok = enviar_marcacion(args.url, Path(args.imagen))
        sys.exit(0 if ok else 1)
    modo_interactivo(args.url)


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nInterrumpido.")

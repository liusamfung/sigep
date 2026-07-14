"""
SIGEP · Agente de Hardware (Puente local del lector de huellas)
================================================================

Este agente corre en la MISMA máquina donde se conecta el lector USB de
huellas y hace de puente entre el hardware y la aplicación web:

  1. ENROLAMIENTO (registro de internos):
     Expone un servidor HTTP local en http://localhost:5001
        POST /capturar  -> captura una huella y devuelve
                           { huellaToken, huellaTemplate, calidad }
        GET  /estado    -> estado del lector
     El frontend Angular llama a /capturar al registrar un preso y guarda
     los datos biométricos devueltos.

  2. MARCACIÓN (pase de lista):
        python main.py --token <huellaToken>   -> envía una marcación al backend
        python main.py --serve                 -> (por defecto) levanta el puente

╔══════════════════════════════════════════════════════════════════════╗
║  PUNTO DE INTEGRACIÓN DEL SDK DEL LECTOR                              ║
║  Cuando llegue tu lector (SecuGen, DigitalPersona, etc.), reemplaza   ║
║  el cuerpo de `capturar_huella()` por las llamadas reales al SDK.     ║
║  El resto del sistema (web + backend) NO necesita cambios.            ║
╚══════════════════════════════════════════════════════════════════════╝

Python 3.12 · Requisitos: pip install -r requirements.txt
"""

from __future__ import annotations

import argparse
import base64
import json
import random
import secrets
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

try:
    import requests
except ImportError:  # pragma: no cover
    requests = None

# Evitar UnicodeEncodeError al imprimir emojis en consolas Windows (cp1252).
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # pragma: no cover
    pass


# --------------------------------------------------------------------------- #
# Configuración
# --------------------------------------------------------------------------- #
DEFAULT_API_URL = "http://localhost:3000"   # Backend NestJS
ENDPOINT_MARCAR = "/asistencias/marcar"
AGENT_HOST = "127.0.0.1"
AGENT_PORT = 5001                            # Puente local para el frontend
LECTOR_ID = "LECTOR-CELDA-A101"
TIMEOUT = 5


# --------------------------------------------------------------------------- #
#  ⇩⇩⇩  INTEGRACIÓN DEL SDK DEL LECTOR — reemplazar cuando llegue el hardware
# --------------------------------------------------------------------------- #
def capturar_huella() -> dict:
    """
    Captura una huella del lector y devuelve sus datos biométricos.

    ► Con hardware real:
        1. Inicializa el dispositivo (SDK del fabricante).
        2. Espera a que el usuario coloque el dedo y captura la imagen.
        3. Extrae la PLANTILLA biométrica (bytes) y calcula su calidad.
        4. Codifica la plantilla en base64 y genera/deriva un token único.
        5. Devuelve el diccionario con las mismas claves de abajo.

    Debe devolver: {huellaToken, huellaTemplate (base64), calidad, simulado}
    """
    # ─────────── SIMULACIÓN (mientras no está conectado el lector) ───────────
    time.sleep(1.2)  # latencia simulada del escaneo dactilar
    token = "hst_" + secrets.token_hex(16)
    template = base64.b64encode(secrets.token_bytes(256)).decode("ascii")
    calidad = random.randint(82, 99)
    return {
        "huellaToken": token,
        "huellaTemplate": template,
        "calidad": calidad,
        "simulado": True,
    }


def estado_lector() -> dict:
    """Estado del lector para que el frontend lo muestre."""
    # Con hardware real: consultar si el dispositivo está presente/inicializado.
    return {
        "conectado": True,
        "lector": "Simulado (sin hardware conectado)",
        "modo": "simulado",
    }


# --------------------------------------------------------------------------- #
# Servidor HTTP local (puente para el frontend)
# --------------------------------------------------------------------------- #
class AgenteHandler(BaseHTTPRequestHandler):
    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _responder(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self._cors()
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # preflight CORS
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self) -> None:
        if self.path.rstrip("/") == "/estado":
            self._responder(200, estado_lector())
        else:
            self._responder(404, {"error": "Ruta no encontrada"})

    def do_POST(self) -> None:
        if self.path.rstrip("/") == "/capturar":
            print("  🔎 Capturando huella en el lector...", flush=True)
            try:
                huella = capturar_huella()
                print(f"  ✅ Huella capturada (calidad {huella['calidad']}%).", flush=True)
                self._responder(200, huella)
            except Exception as exc:  # pragma: no cover
                self._responder(500, {"error": str(exc)})
        else:
            self._responder(404, {"error": "Ruta no encontrada"})

    def log_message(self, *_args) -> None:  # silenciar el log por petición
        return


def servir() -> None:
    servidor = ThreadingHTTPServer((AGENT_HOST, AGENT_PORT), AgenteHandler)
    print("=" * 60)
    print(" SIGEP · Agente del lector de huellas (puente local)".center(60))
    print("=" * 60)
    print(f" Escuchando en   http://{AGENT_HOST}:{AGENT_PORT}")
    print(f" Enrolamiento    POST /capturar")
    print(f" Estado lector   GET  /estado")
    print(f" Lector          {estado_lector()['lector']}")
    print(" (Ctrl+C para detener)")
    print("=" * 60)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nAgente detenido.")
        servidor.shutdown()


# --------------------------------------------------------------------------- #
# Envío de marcación al backend (modo CLI / pase de lista)
# --------------------------------------------------------------------------- #
def enviar_marcacion(api_url: str, huella_token: str) -> bool:
    if requests is None:
        print("[ERROR] Falta 'requests'. Ejecuta: pip install -r requirements.txt")
        return False
    url = f"{api_url.rstrip('/')}{ENDPOINT_MARCAR}"
    payload = {"huellaToken": huella_token, "lectorId": LECTOR_ID}
    print("  🔎 Enviando marcación al backend...", flush=True)
    try:
        resp = requests.post(url, json=payload, timeout=TIMEOUT)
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
    try:
        detalle = resp.json().get("message", "")
    except ValueError:
        detalle = resp.text
    print(f"  ⚠️  Rechazada (HTTP {resp.status_code}): {detalle}")
    return False


# --------------------------------------------------------------------------- #
# Entrada principal
# --------------------------------------------------------------------------- #
def main() -> None:
    parser = argparse.ArgumentParser(description="Agente del lector de huellas SIGEP")
    parser.add_argument("--serve", action="store_true",
                        help="Levanta el puente HTTP para el frontend (por defecto)")
    parser.add_argument("--url", default=DEFAULT_API_URL, help="URL del backend NestJS")
    parser.add_argument("--token", help="Envía una marcación con este huellaToken y termina")
    args = parser.parse_args()

    if args.token:
        ok = enviar_marcacion(args.url, args.token)
        sys.exit(0 if ok else 1)

    # Por defecto: levantar el puente de captura.
    servir()


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nAgente interrumpido.")

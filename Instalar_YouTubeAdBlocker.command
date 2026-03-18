#!/bin/bash
# ═══════════════════════════════════════════════════
# YouTube Ad Blocker - Instalador Rápido
# Desarrollado por Joan Rodriguez © 2026
# ═══════════════════════════════════════════════════

clear
echo ""
echo "  ╔═══════════════════════════════════════════╗"
echo "  ║   YouTube Ad Blocker - Instalador         ║"
echo "  ║   por Joan Rodriguez                      ║"
echo "  ╚═══════════════════════════════════════════╝"
echo ""

# Find the app - check multiple locations
APP_SRC=""
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Check if DMG is mounted
if [ -d "/Volumes/YouTube Ad Blocker - Joan Rodriguez/YouTubeAdBlocker.app" ]; then
    APP_SRC="/Volumes/YouTube Ad Blocker - Joan Rodriguez/YouTubeAdBlocker.app"
elif [ -d "$SCRIPT_DIR/YouTubeAdBlocker.app" ]; then
    APP_SRC="$SCRIPT_DIR/YouTubeAdBlocker.app"
elif [ -d "/Applications/YouTubeAdBlocker.app" ]; then
    echo "  ✓ YouTube Ad Blocker ya está instalado."
    echo ""
    echo "  Abriendo la app..."
    open /Applications/YouTubeAdBlocker.app
    echo ""
    echo "  Ahora ve a Safari → Settings → Extensions"
    echo "  y activa YouTube Ad Blocker."
    echo ""
    read -p "  Presiona Enter para cerrar..."
    exit 0
fi

if [ -z "$APP_SRC" ]; then
    # Try to build from source
    PROJECT_DIR="$HOME/Desktop/YouTubeAdBlocker"
    if [ -d "$PROJECT_DIR/YouTubeAdBlocker.xcodeproj" ]; then
        echo "  Compilando desde código fuente..."
        echo ""
        xcodebuild -project "$PROJECT_DIR/YouTubeAdBlocker.xcodeproj" \
            -scheme YouTubeAdBlocker -configuration Release \
            clean build 2>&1 | grep -E "BUILD"

        APP_SRC="$(find ~/Library/Developer/Xcode/DerivedData/YouTubeAdBlocker-*/Build/Products/Release -name 'YouTubeAdBlocker.app' -maxdepth 1 2>/dev/null | head -1)"
    fi
fi

if [ -z "$APP_SRC" ] || [ ! -d "$APP_SRC" ]; then
    echo "  ✗ No se encontró YouTubeAdBlocker.app"
    echo "    Asegúrate de que el DMG esté montado o que"
    echo "    el proyecto esté en ~/Desktop/YouTubeAdBlocker/"
    echo ""
    read -p "  Presiona Enter para cerrar..."
    exit 1
fi

echo "  Encontrado: $APP_SRC"
echo ""

# Remove old version if exists
if [ -d "/Applications/YouTubeAdBlocker.app" ]; then
    echo "  Eliminando versión anterior..."
    rm -rf "/Applications/YouTubeAdBlocker.app"
fi

# Copy to Applications
echo "  Instalando en /Applications..."
cp -R "$APP_SRC" /Applications/

if [ $? -eq 0 ]; then
    echo ""
    echo "  ✓ ¡Instalación completada!"
    echo ""
    echo "  Abriendo YouTube Ad Blocker..."
    open /Applications/YouTubeAdBlocker.app
    echo ""
    echo "  ═══════════════════════════════════════════"
    echo "  SIGUIENTE PASO EN SAFARI:"
    echo "  ═══════════════════════════════════════════"
    echo ""
    echo "  1. Safari → Settings → Advanced"
    echo "     → Marca 'Show features for web developers'"
    echo ""
    echo "  2. Safari → Develop → Allow Unsigned Extensions"
    echo ""
    echo "  3. Safari → Settings → Extensions"
    echo "     → Activa 'YouTube Ad Blocker'"
    echo ""
    echo "  4. ¡Recarga YouTube y disfruta sin anuncios!"
    echo ""
    echo "  ═══════════════════════════════════════════"
    echo "  YouTube Ad Blocker v1.0 © 2026 Joan Rodriguez"
    echo "  ═══════════════════════════════════════════"
else
    echo "  ✗ Error al copiar. Intentando con permisos..."
    sudo cp -R "$APP_SRC" /Applications/
    if [ $? -eq 0 ]; then
        echo "  ✓ ¡Instalado con éxito!"
        open /Applications/YouTubeAdBlocker.app
    else
        echo "  ✗ No se pudo instalar."
    fi
fi

echo ""
read -p "  Presiona Enter para cerrar..."

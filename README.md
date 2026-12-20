# GFN Matcher

Userscript that reads your Steam Family library, matches it against the GeForce NOW catalog, and can batch-add missing titles to your GFN library.

[English](#english) | [Español](#español)

[![Status](https://img.shields.io/badge/status-beta-orange)](https://github.com/karmadev0/gfn-matcher/issues)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Type](https://img.shields.io/badge/type-userscript-informational)](https://raw.githubusercontent.com/karmadev0/gfn-matcher/main/gfn-matcher.user.js)

> **Beta notice:** Full scans can take several minutes and may occasionally fail. Report bugs via [Issues](https://github.com/karmadev0/gfn-matcher/issues).  
> Unofficial project, not affiliated with Valve, Steam, NVIDIA, or GeForce NOW. Trademarks belong to their respective owners.  
> Built by [karmadev0](https://github.com/karmadev0) with AI assistance (Claude, Anthropic).

---

## English

### Contents

- [Install](#install)
- [Usage](#usage)
- [Match States](#match-states)
- [How It Works](#how-it-works)
- [Limitations & Risks](#limitations--risks)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Privacy & Contributing](#privacy--contributing)

### Install

1. Install a userscript manager: [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. **Chromium browsers (Chrome, Edge, Brave):** open `chrome://extensions` (or `edge://extensions` / `brave://extensions`), enable **Developer mode**, and on recent Chrome builds enable **Allow User Scripts** in the manager's extension details.
3. Open [gfn-matcher.user.js](https://raw.githubusercontent.com/karmadev0/gfn-matcher/main/gfn-matcher.user.js) to install (auto-updates enabled).
4. Go to [play.geforcenow.com](https://play.geforcenow.com/) and click the green **GFN Matcher** button.

### Usage

| Action | Description |
| :--- | :--- |
| **Analyze all** | Navigates to Steam, reads your family library, and returns to GFN to match titles. Requires active sessions on both sites in the same browser. |
| **Library** | Searchable list with status filters and review controls. |
| **Add what's missing** | Batch-adds matched catalog titles to GFN. Supports stopping and undoing the last batch. |
| **Tools** | Re-read Steam, run individual steps, verify, export CSV, import JSON. |
| **Cancel** | Red button shown during long tasks to abort execution. |

### Match States

| Filter | Meaning | Confidence |
| :--- | :--- | :--- |
| **On GFN** | Already present in your GFN library. | High |
| **By name** | Matched by title fallback instead of AppID. | Review recommended |
| **Possible** | Fuzzy/candidate catalog match. | Review recommended |
| **Not on GFN** | No catalog match found. | N/A |

### How It Works

```text
Steam Family Library -> Read titles (may temporarily switch store locale to EN, then restore)
       |
       v
GeForce NOW Catalog  -> Match by Steam AppID first, then by name
       |
       v
Batch Action         -> Equivalent to clicking "I own it" per title (with undo support)
```

### Limitations & Risks

- **Runtime:** Roughly ~10 minutes per 100 games (e.g., ~20 minutes for 210 titles). Speeding this up is a primary goal for `1.0`.
- **DOM coupling:** Relies on current Steam and GeForce NOW web structures; UI changes can break parts of the flow.
- **Account actions:** Automating "Add what's missing" performs actions on your GFN account. Use at your own risk and verify your library after undoing a batch.
- **Session requirement:** Both Steam and GFN must be signed in within the same browser profile.

### Troubleshooting

- **Green button missing:** Verify the script is enabled, Developer mode / Allow User Scripts is active, and reload GFN.
- **Steam login prompt:** Sign in at `store.steampowered.com` in the same browser, then retry **Analyze all**.
- **Stuck task:** Click **Cancel**, reload the page, and run the step again.

### Roadmap

- [ ] Faster, more reliable library loading (target: full analysis under 5 minutes).
- [ ] Fewer manual steps and higher fault tolerance.
- [ ] Additional stores/launchers (e.g., Epic Games, Battle.net).
- [ ] Improved catalog matching accuracy.

### Privacy & Contributing

- **Privacy:** Runs locally in your browser with no backend servers. Requests go directly from your session to Steam and GFN; your list stays in `localStorage`.
- **Localization:** UI translations (EN, ES, IT, JA, ZH, KO, FR, RU, AR, HI) are AI-assisted; PRs for fixes are welcome.
- **Bug reports:** Include browser, userscript manager, script version, and reproduction steps. License: [MIT](LICENSE).

---

## Español

### Contenido

- [Instalación](#instalación)
- [Uso](#uso)
- [Estados de cruce](#estados-de-cruce)
- [Cómo funciona](#cómo-funciona)
- [Limitaciones y riesgos](#limitaciones-y-riesgos)
- [Solución de problemas](#solución-de-problemas)
- [Hoja de ruta](#hoja-de-ruta)
- [Privacidad y contribución](#privacidad-y-contribución)

### Instalación

1. Instala un gestor de userscripts: [Tampermonkey](https://www.tampermonkey.net/) o [Violentmonkey](https://violentmonkey.github.io/).
2. **Navegadores Chromium (Chrome, Edge, Brave):** abre `chrome://extensions` (o `edge://extensions` / `brave://extensions`), activa el **Modo desarrollador** y, en versiones recientes de Chrome, **Permitir scripts de usuario** en los detalles del gestor.
3. Abre [gfn-matcher.user.js](https://raw.githubusercontent.com/karmadev0/gfn-matcher/main/gfn-matcher.user.js) para instalarlo (incluye autoactualización).
4. Entra a [play.geforcenow.com](https://play.geforcenow.com/) y pulsa el botón verde **GFN Matcher**.

### Uso

| Acción | Descripción |
| :--- | :--- |
| **Analizar todo** | Va a Steam, lee tu biblioteca familiar y vuelve a GFN para cruzarla. Requiere sesión activa en ambos sitios en el mismo navegador. |
| **Biblioteca** | Listado con buscador y filtros por estado. |
| **Añadir lo que falta** | Agrega por lotes los juegos detectados en el catálogo. Permite detener y deshacer el último lote. |
| **Herramientas** | Releer Steam, pasos individuales, verificar, exportar CSV e importar JSON. |
| **Cancelar** | Botón rojo visible durante tareas largas para abortar el proceso. |

### Estados de cruce

| Filtro | Significado | Confianza |
| :--- | :--- | :--- |
| **En GFN** | Ya está en tu biblioteca de GeForce NOW. | Alta |
| **Por nombre** | Coincidencia por título como respaldo (sin AppID). | Revisar antes |
| **Posible** | Candidato aproximado en el catálogo. | Revisar antes |
| **No está** | Sin coincidencia en el catálogo. | N/A |

### Cómo funciona

```text
Biblioteca familiar Steam -> Leer lista (puede cambiar idioma de tienda a EN temporalmente y restaurar)
           |
           v
Catálogo GeForce NOW     -> Cruce por AppID primero, luego por nombre
           |
           v
Acción por lote          -> Equivale a pulsar "Lo tengo" por juego (con opción de deshacer)
```

### Limitaciones y riesgos

- **Tiempo de ejecución:** ~10 minutos por cada 100 juegos (unos 20 minutos para 210). Reducirlo es el foco principal para `1.0`.
- **Acoplamiento al DOM:** Depende de la estructura actual de Steam y GeForce NOW; cambios en sus webs pueden romper el flujo.
- **Acciones en cuenta:** Automatiza cambios en tu cuenta de GFN. Úsalo bajo tu responsabilidad y revisa la biblioteca tras deshacer un lote.
- **Sesiones:** Requiere sesión iniciada en Steam y GFN dentro del mismo perfil del navegador.

### Solución de problemas

- **No sale el botón verde:** confirma que el script está activo, que Modo desarrollador / Permitir scripts de usuario está encendido y recarga GFN.
- **Pide login en Steam:** inicia sesión en `store.steampowered.com` en el mismo navegador y reintenta **Analizar todo**.
- **Proceso colgado:** pulsa **Cancelar**, recarga la página y repite el paso.

### Hoja de ruta

- [ ] Carga más rápida y estable (objetivo: análisis completo en menos de 5 minutos).
- [ ] Menos pasos manuales y mayor tolerancia a fallos.
- [ ] Soporte para más tiendas/launchers (p. ej. Epic Games, Battle.net).
- [ ] Mejor precisión en el cruce de catálogos.

### Privacidad y contribución

- **Privacidad:** se ejecuta en local en tu navegador sin servidores propios. Las peticiones salen de tu sesión hacia Steam y GFN; la lista queda en `localStorage`.
- **Idiomas:** las traducciones de la interfaz (EN, ES, IT, JA, ZH, KO, FR, RU, AR, HI) tienen asistencia de IA; se aceptan PRs para corregirlas.
- **Reportes:** indica navegador, gestor de userscripts, versión del script y pasos para reproducir. Licencia: [MIT](LICENSE).
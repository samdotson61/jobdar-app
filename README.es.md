# Jobdar

[🇺🇸 English](README.md) · **🇲🇽 Español**

Un centro de búsqueda de empleo bilingüe (inglés estadounidense / Español) en EE. UU. para
**recién graduados y personas que se incorporan al mundo laboral** — incluidas las que **no
tienen un título universitario**. **Adaptable por región** (Medio Oeste por defecto; cambia a
Sur, Suroeste, Noreste, Oeste o todo el país) y **de nivel inicial por defecto** (cambia a nivel
intermedio, y senior cuando tú lo elijas).

Jobdar escanea las páginas de empleo de las empresas (con soporte de primera clase para
**Workday** e **iCIMS**, los ATS que dominan a las grandes empresas de EE. UU.), evalúa cada
puesto frente a tu currículum, adapta un CV y una carta de presentación compatibles con ATS, y
registra cada postulación.

**Para qué sirve Jobdar: para encontrar los empleos en los que es probable que te llamen a entrevista.**
Cada puntuación es la lectura de Jobdar de cómo vería tu currículum, frente a esa oferta, la persona que
revisa las postulaciones. **Postular** significa que una entrevista es probable, **Investigar** que es
posible pero hay una brecha que conviene revisar antes, y **Descartar** que, tal como están las cosas, es
poco probable. La puntuación no mide qué tan atractivo es un empleo ni si podrías crecer hasta él: mide si
te darían la entrevista.

> **Estado:** Fases 0–7, 5.5, 7.7, 7.8, 8b, 8a, 8c, 8e + 8f **completas**, **Fase 10 L0–L5 entregada** —
> **Jobdar CLI `1.76.0`** + **app `1.37.0`** + **escritorio `0.5.2`** — la app de escritorio ahora se instala
> como cualquier otra: descárgala, ábrela y **un clic configura la IA privada y gratuita (sin terminal)**.
> Núcleo bilingüe; **nueve escáneres
> verificados en vivo** (Workday, iCIMS, Greenhouse, Lever, Ashby, UKG, Workable, micrositios de DirectEmployers + lectores opcionales de JSON-LD y Jibe) más un
> agregador federal **USAJobs** opcional (con tu propia clave gratuita); selectores
> de nivel y región y el asistente `jobdar init`; la tubería completa **descubrir → prefiltrar → evaluar →
> registrar → construir** — `scan` encuentra y filtra puestos (nunca los puntúa), `jobdar prescreen`
> **filtra y ordena la cola sin gastar tokens** (los requisitos duros descartan con una razón citada, nunca
> en silencio), el modelo (`jobdar eval`) puntúa qué tan probable es una entrevista (0–5 → Postular / Investigar / Descartar)
> y la registra — un puesto o **lotes con `--next N`** (5/10/15… tope de 50) con una **barra de progreso
> de radar**, y cada evaluación termina indicando **dónde está tu informe de empleos** — tú avanzas el
> estado (`a` en la TUI o `jobdar tracker --set`), `jobdar outreach` encuentra
> el **contacto cálido** y mantiene los seguimientos corteses por construcción, y `jobdar pdf` construye el
> currículum ATS adaptado; una TUI desplazable con cursor + un panel web con analíticas; frescura
> (`posted` / `first_seen`, `scan --prune`); y un escaneo diario de todos los portales del catálogo que
> guarda un historial público de cuándo aparecen y desaparecen las publicaciones — la base para las
> lecturas del patrón de contratación de cada empleador (ROADMAP Fase 7.9; aún no se muestra nada en
> las apps). Y la **app de iPhone ya ejecuta toda la tubería
> completamente en el teléfono** — escaneo nativo, evaluación/adaptación/contacto en el dispositivo vía
> llama.rn, un gestor de modelos integrado — **sin Mac, sin servidor. TestFlight aún no ha empezado**
> (espera el registro en App Store Connect — Fase 10 L6). Pendiente para el 1.0 de la CLI: publicar en npm + marketplace, y luego una beta cerrada.
> Consulta **[ROADMAP.md](ROADMAP.md)** para el plan completo y
> **[CHANGELOG.md](CHANGELOG.md)** para lo ya entregado.

## La forma más fácil de empezar: la app de escritorio (Mac + Windows, beta)

Sin terminal, sin cuenta, sin clave de API. Unos 15 minutos la primera vez, casi todo es una descarga.

1. **Consigue el archivo para tu computadora** en tu invitación a la beta:

   | Tu computadora | Archivo |
   |---|---|
   | Mac con Apple Silicon (M1 o posterior) | `Jobdar-beta-0.5.2-mac-arm64.zip` |
   | Mac con Intel | `Jobdar-beta-0.5.2-mac-x64.zip` |
   | PC con Windows | `Jobdar-beta-0.5.2-win-x64.exe` |
   | Windows en ARM | `Jobdar-beta-0.5.2-win-arm64.exe` |

2. **Instálala.**
   - **Mac:** haz doble clic en el zip, arrastra **Jobdar** a **Aplicaciones** y ábrela. La beta aún no está
     notarizada por Apple, así que la primera vez macOS dice *"Apple no pudo verificar que 'Jobdar' esté libre
     de malware"* — haz clic en **Listo**, abre **Ajustes del Sistema → Privacidad y seguridad**, baja hasta
     el final, haz clic en **Abrir de todos modos** junto a Jobdar y confirma con tu contraseña. Solo se hace
     una vez. (En macOS 14 o anterior: clic derecho en Jobdar → **Abrir** → **Abrir**.)
   - **Windows:** ejecuta el `.exe`. Si aparece SmartScreen, haz clic en **Más información → Ejecutar de
     todas formas**.
3. **En la app:** sube tu currículum (PDF o Word — o solo elige tu región y nivel) y haz clic en
   **Configurar la IA (2.7 GB, una sola vez)**. Eso descarga la IA pequeña que evalúa empleos **en tu
   computadora**; puedes buscar mientras se descarga, y después arranca sola cada vez que abres Jobdar.
4. **Buscar → Postular → Evaluar.** Cada puesto evaluado dice *por qué* (Postula / Investiga / No), y puedes
   adaptar tu currículum o redactar una nota cortés para alguien de la empresa.

Todo — tu currículum, tus resultados y la IA — se queda en una sola carpeta de tu computadora, `~/.jobdar`
(la IA vive en `~/.jobdar/ai`). Para desinstalar, borra la app y esa carpeta. La guía completa para
probadores, con solución de problemas y qué contiene el informe beta, está en
**[docs/desktop-beta.md](docs/desktop-beta.md)** (en inglés).

## Tus datos se quedan en local

Tu currículum y tu historial se quedan **en tu dispositivo** (o en tu navegador, en la aplicación
web). El modelo que hace el trabajo es **intercambiable**:

- **Modelo en el dispositivo por defecto** — privado, sin clave de API, sin costo (ideal para
  personas no técnicas).
- **Complemento de API (opcional)** — trae tu propia clave para mayor precisión; solo se envía la
  porción mínima, con retención cero.
- **Nube confidencial** — una opción posterior para calidad de nube que el operador no puede leer.

El escáner solo toca ofertas de empleo **públicas** — nunca tu currículum — así que **no alojamos
datos personales**. Eso protege tu privacidad y limita nuestra responsabilidad. Consulta
**[SECURITY.md](SECURITY.md)** y **[Legal y uso responsable](docs/legal.md)** para conocer todo el enfoque (cero telemetría, escáneres con protección anti-SSRF).

**Tu perfil nunca llega a un repositorio.** `config/profile.yml` (nombre, área metropolitana, salario
objetivo — creado por `jobdar init` a partir de tus respuestas o tu currículum) y `config/portals.yml`
(las empresas que sigues) están **en .gitignore y excluidos del paquete de npm**; el repositorio solo
incluye plantillas `*.example.yml` sin datos personales. Tu currículum (`data/cv.md`), tu clave de API y
tu flujo viven en el directorio `data/`, también ignorado por git.

**Portátil entre dispositivos.** Todos tus datos viven en un único *directorio de datos del usuario*:
las instalaciones nuevas (incluido el instalador de un comando) usan `~/.jobdar` — separado del código,
así las actualizaciones nunca lo borran — mientras que un clon que ya tiene `config/profile.yml` guarda
todo dentro de esa carpeta (una unidad autónoma y móvil), y **`JOBDAR_HOME`** lo reubica donde quieras.
Cambiar de equipo = copiar una carpeta; `jobdar doctor` muestra el directorio activo. Las tablas de
idioma y el catálogo de empleadores viajan con el código, así que funcionan desde cualquier ubicación.

## Tres superficies, un mismo motor

- **CLI (disponible hoy — la columna vertebral)** — local primero. Escanear, prefiltrar y registrar no
  necesitan modelo; `jobdar backend --install` agrega el modelo local privado y gratuito para
  evaluar/adaptar, o usa tu propia CLI/API de IA.
- **App de escritorio (builds beta para Mac + Windows — la forma más fácil de empezar, y la superficie de
  pruebas)** — el motor completo + la misma interfaz que la app del teléfono en una sola ventana de doble
  clic, corriendo por completo en tu máquina. **Incluye el motor de IA local**: un clic descarga el modelo
  (2.7 GB, una vez) con una barra de progreso real, y luego la IA arranca y se detiene con la app — sin
  terminal en ningún paso (0.4.0). Los probadores responden **"¿Postularías?"** en cada puesto puntuado y
  exportan un **informe beta sin datos personales** que analizamos para mejorar el evaluador. Ver
  [los pasos de arriba](#la-forma-más-fácil-de-empezar-la-app-de-escritorio-mac--windows-beta) y
  [docs/desktop-beta.md](docs/desktop-beta.md).
- **App de iPhone (construida y funcionando por completo en el dispositivo — todavía no en TestFlight)** — toda la tubería corre **en el
  teléfono**: escanear → prefiltrar → evaluar → adaptar → contactar, con el modelo descargado dentro de
  la app. Sin Mac, sin servidor, sin cuenta; tu currículum nunca sale del dispositivo. **TestFlight es el
  siguiente paso y aún no ha empezado** (registro en App Store Connect + `eas init`)
  ([Fase 10](ROADMAP.md#phase-10--fully-local-iphone-active-direction-locked-2026-07-08)); Android llega
  después con la misma base.
- **Aplicación web (después — [Fase 9](ROADMAP.md#phase-9--web-and-mobile-apps-future--post-10),
  jobdar.ai)** — una app alojada, multiplataforma y bilingüe para personas no técnicas: sube un currículum
  y recibe orientación hacia empleos que encajan, con poco esfuerzo. La evaluación se queda **de tu lado**
  por defecto, así que el currículum nunca sale de tu dispositivo. Objetivos: **facilidad de uso** y
  **precisión**.

## Uso de la CLI

`jobdar` es un solo comando con subcomandos sencillos — y `jd` es su alias corto (`jd scan` ≡ `jobdar scan`):

```bash
jobdar init           # asistente de configuración bilingüe (región, nivel, perfil)
jobdar scan           # escanea portales en busca de nuevos puestos (sin modelo)
jobdar seed --region midwest --write   # agrega empleadores reales de tu región
jobdar init --metros "Cincinnati, OH; Chicago, IL"   # busca en varias ciudades en lugar de toda una región
jobdar prescreen      # filtra y ordena los puestos pendientes por probabilidad (sin modelo)
jobdar eval <url>     # evalúa un puesto frente a tu currículum
jobdar eval --next 10 # puntúa automáticamente los 10 mejores pendientes (5, 10, 15 … hasta 50) — con barra de radar
jobdar recheck        # verifica que los puestos puntuados sigan publicados (los retirados lo dicen — sin modelo)
jobdar feedback <puesto> --good|--bad  # califica un veredicto; construye el conjunto local que calibra el evaluador
jobdar report         # escribe el informe beta (flujo + calificaciones + acuerdo, sin datos personales) en data/reports/
jobdar tailor [empresa] # IA: resumen de CV + carta para el puesto (fundamentado, modelo local)
jobdar pdf [empresa]  # currículum adaptado para ATS → output/ (HTML, +PDF con Playwright)
jobdar outreach <url> # encuentra personas a quienes contactar; seguimientos corteses, aplicados
jobdar tracker        # consulta tus postulaciones
jobdar dashboard      # panel web local de tu flujo
jobdar tui            # panel interactivo en la terminal
jobdar doctor         # revisa tu configuración
```

**Instalación (funciona hoy):**

```bash
curl -fsSL https://raw.githubusercontent.com/samdotson61/jobdar-app/main/install.sh | bash
```

Windows (PowerShell): `irm https://raw.githubusercontent.com/samdotson61/jobdar-app/main/install.ps1 | iex`.
¿Sin instalador? `git clone https://github.com/samdotson61/jobdar-app && cd jobdar-app && npm install &&
node bin/jobdar init`. (`npm i -g jobdar` / `npx jobdar` llegan con la publicación 1.0 en npm — consulta
[RELEASING.md](RELEASING.md).) Dentro de una CLI de IA como Claude Code, las mismas acciones están
disponibles como el comando de barra `/jobdar scan`, `/jobdar eval`, etc.

¿Nuevo/a por aquí? La **[guía Empezar](docs/getting-started.es.md)** es la ruta de 5 minutos desde la
instalación hasta tu primer escaneo — `jobdar init` te guía en inglés o español, sin editar YAML.

## Para quién es Jobdar

1. **Recién graduados** — personas con título que buscan su primer puesto profesional, en sus 20.
2. **Personas que se incorporan al mundo laboral** — incluidas las que no tienen título, quienes
   cambian de carrera y quienes buscan empleo por primera vez.

**El nivel inicial es el predeterminado**, pero los niveles son **ajustables**: incluye puestos de
nivel intermedio, o activa senior (que entonces se clasifica con normalidad, sin penalización).

## Por qué Jobdar es diferente

- **Inglés estadounidense + español**, paridad completa (inglés primario) — en la CLI y las apps.
- **Escáner para grandes empresas de EE. UU.** — Workday + iCIMS primero, más Greenhouse/Lever/Ashby/Workable. `jobdar eval <enlace>` también lee una página de empleo que ningún portal cubre cuando la página publica la oferta como datos estructurados (JSON-LD o microdatos de schema.org — los sitios de SuccessFactors como jobs.uc.edu lo hacen), por HTTPS y solo desde el sitio de esa página.
- **Flujo descubrir → prefiltrar → evaluar** — `scan` encuentra y filtra puestos pero **nunca los puntúa**; `jobdar prescreen` descarta requisitos duros (años exigidos, autorización de seguridad activa, título obligatorio) **con una razón citada — nunca en silencio** — y ordena el resto por coincidencia de habilidades + frescura; el modelo (`jobdar eval`) puntúa **0–5** qué tan probable es que tu currículum te consiga una entrevista para esa oferta y registra una banda **Postular / Investigar / Descartar** — un Postular al que le faltan dos o más requisitos indicados queda en Investigar, y la nota los nombra; también un Postular cuyo currículum muestra menos de la mitad de los años de ese tipo de trabajo que pide el anuncio. Solo la falta de un título, una licencia, una certificación o una autorización de seguridad manda un puesto a Descartar por sí sola — una herramienta o un sector que falta cuenta como un requisito no cumplido más. Cuando un puesto pide **años de experiencia**, Jobdar cuenta solo los años que pasaste haciendo *ese tipo de trabajo*: mide cada empleo de tu currículum por sus propias fechas, le pregunta al modelo cuáles de esos empleos hicieron el trabajo que nombra el requisito y suma solo esos (los proyectos y los estudios nunca cuentan) — así una línea de resumen como "más de cinco años en TI" no cumple un "3+ años gestionando proyectos". Si faltan años, la calificación de experiencia queda en *parcial* (nunca más baja, así una falta de años nunca hunde un puesto por sí sola) y la nota empieza con la cifra ("1 yr 8 mo of this kind of work on the résumé vs 3+ years asked"). Un requisito de título que el propio anuncio dispensa ("licenciatura en TI o campo afín, o experiencia equivalente") nunca cuenta como requisito no cumplido, así que un título en otro campo no puede mandar un puesto a No; la calificación de estudios sigue reflejando el ajuste. Lo mismo vale cuando la dispensa está en la oración siguiente ("Nueve años de experiencia pueden sustituir los requisitos de estudios"), y esa línea de sustitución tampoco cuenta nunca como requisito. Un puesto fuera de tu área metropolitana pierde unas décimas (**0.3** por defecto — `score_weights.location` × 2; `0` lo desactiva), así que un puesto en Columbus nunca empata con el mismo en Cincinnati; los puestos remotos o sin ubicación legible no pierden nada, y la nota dice por qué. Pon `commute_km` (p. ej. `20`) para medir tu propia ciudad por tu trayecto en vez del círculo metropolitano de 60 km — un puesto más lejos pierde las mismas décimas, y la nota da la distancia. Al modelo se le dice a qué distancia está cada puesto ("about 2 miles … a commute, no relocation needed"), así un puesto a pocas millas al otro lado de una frontera estatal nunca se lee como una mudanza; los códigos de estado se leen en mayúsculas o minúsculas ("Highland Heights, Ky"). Busca en **varias ciudades a la vez** con `target_metros` (`init --metros "Cincinnati, OH; Chicago, IL"`, o el campo *Ciudades* en las apps): se escanean los empleadores cercanos a cualquiera de ellas en todas las regiones, se conservan los puestos a menos de 60 km de cualquiera, y ninguna ciudad objetivo resta puntos. La evaluación guarda en la fila la banda salarial publicada y la nota completa del modelo. `jobdar tui` muestra los puestos descubiertos como *pendiente eval* hasta que el modelo los puntúa. **Alcance honesto:** la puntuación compara el *texto del anuncio* con tu currículum — Jobdar no verifica al empleador, y cada informe de evaluación lo dice; `jobdar recheck` verifica que los puestos puntuados sigan publicados (los retirados muestran "ya no publicado" en vez de una insignia verde) — y desde 1.60.0 las vistas verifican por sí mismas: `tui`, `dashboard` y `report` comprueban automáticamente cualquier puesto Postular/Investigar sin verificación del día antes de mostrarlo (`--no-verify` lo omite, p. ej. sin conexión), así un puesto retirado nunca se presenta como oportunidad — y `jobdar feedback` recoge tus 👍/👎 para que `calibrate --feedback` mida — no adivine — cuántas veces acierta el evaluador.
- **Un contacto cálido vale más que una solicitud fría** — `jobdar outreach` construye enlaces de búsqueda de personas en LinkedIn (tú navegas y eliges; Jobdar nunca extrae datos ni envía nada), los borradores los envías tú, y la cadencia cortés — 2 personas por puesto, UN seguimiento tras 5+ días hábiles, y se acabó — la aplica el código.
- **Ajuste de región** — Medio Oeste por defecto; cambia a Noreste/Sureste/Suroeste/Oeste/todo el
  país y las semillas, los filtros de ubicación y la búsqueda se adaptan.
- **Ajuste de nivel** — inicial por defecto; intermedio de primera clase; senior opcional (se
  clasifica con normalidad cuando se elige). Elegir intermedio o senior **agrega** puestos — los de nivel inicial nunca se filtran.
- **Una vía dedicada sin título** — resalta puestos basados en habilidades, de aprendizaje y con
  "o experiencia equivalente".
- **Interruptor de habilidades transferibles** — para quienes cambian de carrera y recién egresan:
  acredita habilidades adyacentes reales frente a los requisitos del puesto y trata un requisito de
  "X+ años en [campo]" como algo que se puede cubrir, no un muro — sin bajar el listón
  (`transferable_skills` / `eval --transferable`).
- **Privado por diseño** — datos en local + modelo en el dispositivo por defecto; nunca alojamos
  tu currículum.
- **Divertido, nunca falso** — el barrido de radar 📡 anima cada paso largo (escanear, prefiltrar,
  evaluar, adaptar, borradores de contacto, calibrar, render de PDF): recuentos honestos que crecen al
  llegar los resultados, ETA medidos y tiempo transcurrido real — nunca un porcentaje inventado. El
  mismo lenguaje de radar llegará a la app.
- **Fácil para cualquiera** — una app de escritorio de doble clic con IA privada de un clic (sin terminal) y
  un asistente de configuración guiado y bilingüe para la CLI hoy; la app de iPhone totalmente en el
  dispositivo (TestFlight pendiente), y después una app web amigable, para personas no técnicas.

## Próximos pasos

La línea de corte del MVP ya está entregada (mira el estado de arriba). Lo que queda, en orden: una **build de
Mac firmada con Developer ID y notarizada, y una página pública de descarga** para la app de escritorio (así
desaparece el paso único de "Abrir de todos modos" — necesita la cuenta de Apple Developer), la **beta
por TestFlight** de la app de iPhone ([Fase 10 L6](ROADMAP.md#phase-10--fully-local-iphone-active-direction-locked-2026-07-08)
— pasos de cuenta), la **publicación en npm + marketplace** y una **beta cerrada** de la CLI (las
decisiones de nombre / organización / licencia están en [RELEASING.md](RELEASING.md)), la recalibración
del evaluador con 👍/👎 reales (`jobdar calibrate --feedback`, al acumular N≥50–100 etiquetas), y luego la
**app web (jobdar.ai)** y **Android** con la misma base.

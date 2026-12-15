# Sistema Bancario Web — Prototipo BBVA

Prototipo académico de banca en línea inspirado en la identidad visual de **BBVA Colombia**.
Permite registrarse, iniciar sesión, ver el resumen de cuentas, abrir y bloquear cuentas,
hacer depósitos, retiros y transferencias, consultar el historial y editar el perfil.

> ⚠️ **Uso académico.** No es el sitio oficial de BBVA ni está relacionado con la entidad.
> Todos los usuarios, cuentas y montos son ficticios. No ingreses datos reales.

## Integrantes

| Integrante | Usuario de GitHub | Módulos |
|---|---|---|
| Vanessa Palacio Amezquita | vane-amez | M1 Autenticación |
| Isabella Martinez| Martinez0837 | M2 y M3 Dashboard y cuentas|
| Sebastian Gil | sebagil05 | M4 Operaciones, despliegue en Render |
| Arnaldo Morales | Eclipsest | M5 y M6 Historial y perfil|

- **Jira:** https://quasarc8.atlassian.net/jira/software/projects/BBVA/boards/10
- **App publicada (GitHub Pages):** https://c8-quasar.github.io/sistema_bancario_web/
- **Backend publicado (Render):** https://sistema-bancario-web-99yx.onrender.com

## Tecnologías

HTML5 semántico, TailwindCSS (CDN), CSS propio con variables de marca, JavaScript ES6+ con
ES Modules (`fetch` + `async/await`), JSON Server **0.17.4**, SweetAlert2, Animate.css y Font Awesome.
No se usa ningún framework de JavaScript.

> La versión de JSON Server está **fijada en 0.17.4** en `package.json` porque los filtros
> (`?email=...`, `?userId=...`) funcionan distinto en la versión 1.x.

## Instalación y ejecución (local)

Requisitos: [Node.js](https://nodejs.org) 18 o superior.

```bash
npm install        # instala JSON Server 0.17.4
npm run server     # levanta la API en http://localhost:3000
```

Luego abre `index.html` con **Live Server** de VS Code (o cualquier servidor estático) en
`localhost` o `127.0.0.1`. Con la página abierta en local, la app usa automáticamente el
JSON Server de tu computador.

> No abras el HTML con doble clic (`file://`): los ES Modules no funcionan así.

## Despliegue

- **Frontend:** GitHub Pages publica los archivos de la rama principal.
- **Backend:** JSON Server corre en Render (plan gratuito) con el script `npm start`.

¿Por qué hace falta Render? GitHub Pages solo sirve archivos estáticos: no puede ejecutar
JSON Server. Además, la página publicada usa HTTPS y el navegador bloquea las peticiones a
servidores HTTP. Por eso el backend también debe estar en internet y con HTTPS.

**Limitaciones conocidas del plan gratuito de Render:**
- Tras ~15 minutos sin uso el servicio se duerme: la primera carga puede tardar 30–50 s.
- Los cambios hechos desde la app no son permanentes: cuando Render se reinicia, `db.json`
  vuelve a los datos semilla del repositorio.

## Cambiar de backend

La dirección del backend está en **un solo lugar**: `js/config.js`.

```js
export const API_URL = esLocal
  ? "http://localhost:3000"                          // ← backend local
  : "https://sistema-bancario-web-99yx.onrender.com"; // ← backend publicado
```

Para usar otro backend (otro puerto u otro servidor) solo se cambia la URL correspondiente.
Ninguna pantalla usa `fetch` directamente: todas llaman a las funciones de `js/api.js`.

## Usuarios de prueba

| Nombre | Correo | Contraseña | Cuentas |
|---|---|---|---|
| Carlos Ramírez | carlos@prueba.com | Prueba123 | Ahorros 4001001234, Corriente 4001005678 |
| Laura Gómez | laura@prueba.com | Prueba123 | Ahorros 4001002222 |
| Andrés Torres | andres@prueba.com | Prueba123 | Ahorros 4001003333, Corriente 4001004444 |

**Probar la validación de menor de edad:** en el registro usa una fecha de nacimiento de
hace menos de 18 años (por ejemplo, alguien que cumple 18 **mañana**). El sistema muestra
el mensaje de acercarse a la oficina y **no** crea el usuario.

## Estructura del proyecto

```
├── index.html            Login
├── pages/
│   ├── registro.html     Registro de usuario
│   ├── dashboard.html    Resumen (M2)
│   ├── cuentas.html      Cuentas (M3)
│   ├── core.html         Operaciones (M4)
│   ├── historial.html    Historial (M5)
│   └── perfil.html       Perfil (M6)
├── js/
│   ├── config.js         Única URL del backend
│   ├── api.js            Todas las peticiones a la API
│   ├── sesion.js         Guardar / leer / borrar la sesión
│   ├── guardia.js        Protección de rutas
│   ├── login.js          Inicio de sesión
│   ├── registro.js       Registro + validación de edad
│   ├── validaciones.js   Cálculo de la edad
│   ├── logout.js         Cierre de sesión con confirmación
│   ├── menu.js           Menú hamburguesa en móvil
│   ├── formatoCuenta.js  Formato de moneda, enmascarado y tipos de movimiento
│   ├── datos.js          Lógica compartida de cuentas (dashboard y cuentas)
│   ├── dashboard.js      Pantalla de inicio
│   ├── cuentas.js        Listado, apertura y bloqueo de cuentas
│   ├── operations.js     Depósitos, retiros y transferencias
│   ├── historial.js      Historial con filtros y paginación
│   └── perfil.js         Edición de datos y contraseña
├── css/                  Estilos propios (variables de marca)
├── img/                  Imágenes de tarjetas y capturas del README
└── db.json               Base de datos de JSON Server
```

## Modelo de datos (`db.json`)

**users** — clientes del banco

| Campo | Ejemplo | Descripción |
|---|---|---|
| id | "1" | Identificador |
| name | "Carlos Ramírez" | Nombre completo |
| document | "1000000001" | Documento (no se puede editar) |
| birthDate | "1990-03-15" | Fecha de nacimiento |
| email | "carlos@prueba.com" | Correo, se usa para iniciar sesión |
| phone | "3001234567" | Teléfono |
| password | "Prueba123" | Contraseña (ficticia) |
| role | "client" | Rol del usuario |
| createdAt | "2026-11-20T10:00:00Z" | Fecha de registro |

**accounts** — cuentas bancarias

| Campo | Ejemplo | Descripción |
|---|---|---|
| id | "101" | Identificador |
| userId | "1" | Dueño de la cuenta |
| number | "4001001234" | Número completo de 10 dígitos (en pantalla se ve `**** 1234`) |
| type | "Ahorros" / "Corriente" | Tipo de cuenta |
| balance | 2650000 | Saldo en pesos |
| status | "active" / "blocked" | Una cuenta bloqueada no puede operar |
| createdAt | "2026-11-25T10:00:00Z" | Fecha de apertura |

**transactions** — movimientos

| Campo | Ejemplo | Descripción |
|---|---|---|
| id | "1" | Identificador |
| accountId | "101" | Cuenta afectada |
| type | "deposito", "retiro", "transferencia_enviada", "transferencia_recibida" | Tipo de movimiento |
| amount | 500000 | Monto (siempre positivo) |
| description | "Pago de nómina" | Concepto |
| targetAccount | "4001002222" o null | Cuenta contraria en transferencias |
| balanceAfter | 2650000 | Saldo de la cuenta después del movimiento |
| date | "2026-12-01T09:00:00Z" | Fecha y hora |

## Decisiones técnicas

- **Sesión en `sessionStorage`:** se borra al cerrar la pestaña. Solo guarda id, nombre y
  correo (nunca la contraseña).
- **Protección de rutas:** las páginas internas cargan `guardia.js`. El `<body>` empieza
  oculto y solo se muestra si hay sesión; si no, redirige al login.
- **Edad:** se calcula comparando año, mes y día (`validaciones.js`), así que quien cumple
  18 mañana todavía es menor.
- **Números de cuenta:** se guardan completos (10 dígitos, únicos en todo el banco) y se
  enmascaran solo al mostrarlos. Para transferir a terceros se escribe el número completo.
- **Saldo fresco:** antes de cada operación se vuelve a pedir la cuenta al servidor, para no
  trabajar con un saldo viejo.

### Transferencias sin transacciones atómicas

JSON Server no tiene transacciones: una transferencia son 4 peticiones separadas
(PATCH al origen, PATCH al destino, POST del egreso y POST del ingreso). Si una falla en la
mitad, el dinero podría quedar descuadrado.

Cómo lo resolvimos (`js/operations.js`, función `ejecutarOperacion`):
1. Cada vez que se cambia un saldo, se anota el saldo anterior.
2. Cada vez que se registra un movimiento, se anota su id.
3. Si cualquier petición falla, `deshacerCambios` devuelve los saldos a su valor anterior
   y borra los movimientos creados. La persona ve un error con SweetAlert2 que dice
   que no se movió dinero.

## Guía de marca

**Colores** (definidos en `css/styles.css` como variables y en la configuración de Tailwind de `core.html`):

| Uso | Color |
|---|---|
| Azul marino (encabezados) | `#072146` |
| Azul BBVA (botones principales) | `#004481` |
| Azul medio (enlaces, acentos) | `#1464A5` |
| Aqua (degradados) | `#2DCCCD` |
| Fondo | `#F4F4F4` / `#F2F5F8` |
| Éxito / ingresos | `#277A3E` |
| Error / egresos | `#DA3851` |

En Tailwind se registraron como `bbva-navy`, `bbva-core`, `bbva-medium`, `bbva-aqua`,
`bbva-success` y `bbva-danger` (por ejemplo `bg-bbva-core`, `text-bbva-navy`).

**Tipografía:** sans-serif del sistema (Arial / la fuente por defecto de Tailwind), sencilla y legible.

**Logo:** el texto "BBVA" en azul de la marca. No se usa el logo oficial.

**Tono:** cercano y claro, en español, tuteando al cliente ("Revisa tu correo y tu contraseña").

## Capturas

### Aplicación

| Login | Registro |
|---|---|
| ![Login](img/login.png) | ![Registro](img/registro.png) |

| Dashboard | Cuentas |
|---|---|
| ![Dashboard](img/dashboard.png) | ![Cuentas](img/cuentas.png) |

| Operaciones | Historial |
|---|---|
| ![Operaciones](img/operaciones.png) | ![Historial](img/historial.png) |

![Perfil](img/perfil.png)

### Tablero de Jira

El proyecto se trabajó en 2 sprints en Jira.

**Sprint 1**

![Jira Sprint 1](img/jira-sprint1.png)

**Sprint 2**

![Jira Sprint 2](img/jira-sprint2.png)
